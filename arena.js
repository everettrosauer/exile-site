/* The arena kit: what every game page shares. Loads after app.js, art.js and stickers.js, before the page's own script. Looks live in arena.css.
     AR.h(tag, cls, ...kids)  btn(text, cls, fn)  ico(name)  fill(id, ...kids)  loud(node, text): makes nodes. loud paints the word "exiled" red
     AR.big(cls, text)               a name in the headline face that always fits its box
     AR.time(iso) when(iso) whenZ(iso) windowOf(iso) day() ZONE     "10 am", "Sunday 10 am", "Sunday 10 am PT", "Sunday early", today in New York (changes at 4 am)
     AR.count(node, iso, done)       a clock that runs down inside node
     AR.api("scores", {league})      reads the sports function. Remembers answers for a few seconds. Asks twice on a bad line, gives up after 12 seconds. Throws a sentence for people
     AR.speak(text) spoken(button, words)      read out loud, not shown. A button whose long name is only heard
     AR.view(line) pic(line) card(line, o) peek(line, o)            a line from the boards as words, as art, as a player card, as a pop out
     AR.tray(node, o)                the slip at the bottom of a phone, at the side of a laptop. tease: fn, what a tap on the button does while picks are missing
     AR.sheet(title, ...kids) shut() toast(text, bad)               a kid with the class "kart" becomes the picture on top
     AR.fly(from, to) confetti(n) boom({title, text, art}) roll(node, from, to) buzz(ms)
     AR.guy(person, mood)            a photo, or their own little guy
     AR.poster({...})                a square picture for the group chat, as a File
     AR.dare({k, lg, n})             the button that puts a result into the group's chat, or null (dare.js). Also {k, say}, {ask:[a, b], q}, {last}, {poke:[names], g, text}. Without a word: the dare that came with the link
     AR.login({...})                 sign in, in a pop out: a name is enough when config.js says guest (seat.js), else by text code. phone:true, it has to be a number. AR.guest(): sits here with only a name
     AR.league()                     the league to start with, always "nfl" or "nba": the switch tapped here, then ?league= in the address, then the player's own choice (the last switch, or First league on /me), then nfl
     AR.chose()                      the same, but null when nobody ever chose. For a page with an All switch: AR.chose() || "all". Never read the store or the address by hand
     AR.store.get/set  rng(words)  shuffle(list, dice)  GAMES */
(function(){
  "use strict";
  const {$, el} = EX, NS = "http://www.w3.org/2000/svg", MIN = 60e3, still = matchMedia("(prefers-reduced-motion:reduce)");
  let calm = false; try { calm = localStorage.getItem("exile_calm") === "true"; } catch (_) {} if (calm) document.documentElement.classList.add("calm");
  const CALM = {get matches(){ return calm || still.matches; }, addEventListener:(...a) => still.addEventListener(...a), set(on){ calm = !!on; AR.store.set("calm", on ? true : null); document.documentElement.classList.toggle("calm", calm); }};      /* less motion: asked for in the phone's settings, or on /me */
  if (parseFloat(getComputedStyle(document.documentElement).fontSize) > 19) document.documentElement.classList.add("big-text");      /* somebody reads with large letters: buttons may take two lines, crowded rows wrap (arena.css) */
  const AR = window.AR = {CALM, skew:0};
  AR.now = () => Date.now() + AR.skew;

  /* ---------- small things kept on this device. Storage can be off or full: then this page remembers by itself until it is closed, and set says false ---------- */
  const mem = new Map();
  AR.store = {
    get(k){ if (mem.has(k)) return JSON.parse(mem.get(k)); try { return JSON.parse(localStorage.getItem("exile_" + k) || "null"); } catch (_) { return null; } },
    set(k, v){ const none = v === null || v === undefined; try { if (none) localStorage.removeItem("exile_" + k); else localStorage.setItem("exile_" + k, JSON.stringify(v)); mem.delete(k); return true; } catch (_) { try { mem.set(k, none ? "null" : JSON.stringify(v)); } catch (_) {} return false; } },
  };

  /* ---------- what nobody sees stands still. An endless animation far below the screen costs a phone as much as one in front of your eyes: it is worked out sixty times a second, for nobody, and the phone gets warm.
     So every one of them is watched, by itself and by the box it lives in (a boat that starts outside of the picture would never come in otherwise). While both are off the screen it has data-far, which is "paused" in
     arena.css. Pages do nothing for it. What ends by itself is left alone, and so are the stickers (s-) and the fans (fn-), they do this on their own.
     An old phone (html.is-slow) gets a bit less: in its first quiet second a small piece of work is timed, three times, and the best one counts (6 ms on a fast processor, 22 and more on one that is three times slower). That is remembered for a week (exile_speed) and counts from the next page on. There the stickers do not blink,
     and an endless animation the graphics chip can not do alone (anything but moving, turning, fading, and everything inside a drawing) has data-still and does not move. ?slow=1 and ?slow=0 say it by hand ---------- */
  let slow = false; AR.slow = on => { if (on === undefined) return slow; slow = !!on; document.documentElement.classList.toggle("is-slow", slow); };
  if (window.IntersectionObserver && document.getAnimations){
    const kin = new WeakMap(), who = new WeakMap(), out = new WeakMap(), dull = new Set(), sight = new IntersectionObserver(l => { l.forEach(e => { const r = e.boundingClientRect; out.set(e.target, !e.isIntersecting && r.width + r.height > 0); }); l.forEach(e => (who.get(e.target) || []).forEach(n => n.toggleAttribute("data-far", kin.get(n).every(t => out.get(t))))); }, {rootMargin:"120px"});
    const chip = /^(offset|computedOffset|easing|composite|transform|opacity|translate|scale|rotate)$/, hard = (n, name) => !!n.ownerSVGElement || n.getAnimations({subtree:true}).some(a => a.effect.target === n && a.animationName === name && a.effect.getKeyframes().some(k => Object.keys(k).some(p => !chip.test(p))));
    const mind = (n, pseudo, name) => { if (!n || dull.has(name) || /^(s|fn)-/.test(name)) return; let k = kin.get(n);
      if (!k){ const c = getComputedStyle(n, pseudo || null); if (!/infinite/.test(c.animationIterationCount)) return dull.add(name); let s = n.ownerSVGElement; while (s && s.ownerSVGElement) s = s.ownerSVGElement; k = s ? [s] : pseudo || c.position === "fixed" || !n.parentElement ? [n] : [n, n.parentElement]; kin.set(n, k); k.forEach(t => who.set(t, (who.get(t) || []).filter(x => x.isConnected).concat(n))); }
      if (slow && !n.hasAttribute("data-still") && hard(n, name)) n.setAttribute("data-still", ""); k.forEach(t => { sight.unobserve(t); sight.observe(t); }); };
    const sweep = () => document.getAnimations().forEach(a => a.effect && a.animationName && mind(a.effect.target, a.effect.pseudoElement, a.animationName));
    document.addEventListener("animationstart", e => mind(e.target, e.pseudoElement, e.animationName)); setTimeout(() => window.requestIdleCallback ? requestIdleCallback(sweep) : sweep(), 3000);
  }
  { const OLD = 18, had = AR.store.get("speed"), by = /[?&]slow=([01])/.exec(location.search), work = () => { const t = performance.now(), l = []; for (let i = 0; i < 8000; i++) l.push({k:"p" + i * 7919 % 8009, v:i}); l.sort((a, b) => a.k < b.k ? -1 : 1); JSON.parse(JSON.stringify([...new Map(l.map(x => [x.k, x])).values()])); return performance.now() - t; };
    if (by) AR.slow(by[1] === "1"); else if (had && Date.now() - had.at < 6048e5) AR.slow(had.ms > OLD);
    else { let ms = 999, n = 0; const idle = f => window.requestIdleCallback ? requestIdleCallback(f, {timeout:4000}) : setTimeout(f, 200), test = () => { if (document.hidden) return; ms = Math.min(ms, work()); if (++n < 3) return idle(test); AR.store.set("speed", {ms:+ms.toFixed(1), at:Date.now()}); }, go = () => setTimeout(idle, 1500, test); document.readyState === "complete" ? go() : addEventListener("load", go); } }
  /* ---------- making nodes ---------- */
  const h = AR.h = (tag, cls, ...kids) => { const n = el(tag, cls); n.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false && k !== "")); return n; };
  const btn = AR.btn = (text, cls, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };
  /* Fills a box and shows it, an empty one goes away. One that the page put away with n.setAttribute("hidden", "keep") is filled and stays away. */
  AR.fill = (id, ...kids) => { const n = typeof id === "string" ? $(id) : id, k = kids.flat().filter(Boolean); n.replaceChildren(...k); if (n.getAttribute("hidden") !== "keep") n.hidden = !k.length; return n; };
  const TRI = {up:'<path d="M6 1.200 11.300 10a.7.7 0 0 1-.6 1H1.300a.7.7 0 0 1-.6-1z"/>', down:'<path d="M6 10.800.7 2a.7.7 0 0 1 .6-1h9.400a.7.7 0 0 1 .6 1z"/>'};
  const INK = AR.INK = {
    check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>', x:'<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>', clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', chev:'<path d="M6.500 9.500 12 15l5.500-5.500"/>', next:'<path d="M9.500 6.500 15 12l-5.500 5.500"/>', back:'<path d="M14.500 6.500 9 12l5.500 5.500"/>',
    lock:'<rect x="5" y="10.500" width="14" height="9.500" rx="2.600"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>', swap:'<path d="M4 8.500h15l-4-4M20 15.500H5l4 4"/>', send:'<path d="M20.500 3.500 10 14M20.500 3.500 14 20.500l-4-6.500-6.500-4z"/>',
    cal:'<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10.500h16M8.500 3.500v4M15.500 3.500v4M9 15l2 2 4-4"/>', slip:'<path d="M6 3.500h12v17l-2.400-1.700-2.400 1.700-2.400-1.700-2.400 1.700L6 20.500z"/><path d="M9 8.500h6M9 12.500h6"/>',
    add:'<circle cx="10" cy="8.500" r="4"/><path d="M3 20c.6-4 3.300-6 7-6 2 0 3.700.6 5 1.700M18.500 14.500v6M15.500 17.500h6"/>', cup:'<path d="M7 4h10v5.500a5 5 0 0 1-10 0zM7 5.500H3.800C3.800 9 5 11 7.600 11.200M17 5.500h3.200c0 3.500-1.200 5.500-3.800 5.700M12 14.500V18M8 20.500h8M9.500 18h5"/>',
    out:'<path d="M12 3v10.500M7.500 9.500 12 14l4.500-4.500M4 19.500h16"/>', users:'<circle cx="9" cy="8.500" r="3.600"/><path d="M2.500 19.500c.5-3.700 3-5.500 6.500-5.500s6 1.800 6.500 5.500M16 5.200a3.600 3.600 0 0 1 0 6.600M18 14.600c2 .7 3.200 2.300 3.500 4.900"/>',
    pen:'<path d="M4.500 19.500l1-4L16 5l3 3L8.500 18.500z"/>', link:'<path d="M9.500 14.500l5-5M8 11l-2.500 2.500a3.500 3.500 0 0 0 5 5L13 16M11 8l2.500-2.500a3.500 3.500 0 0 1 5 5L16 13"/>', door:'<path d="M13 4H6.500v16H13M10.500 12H20M16.500 8.500 20 12l-3.500 3.500"/>', cut:'<circle cx="10" cy="8.500" r="4"/><path d="M3 20c.6-4 3.300-6 7-6 1.500 0 2.800.3 4 .9M16 18h6"/>',
    home:'<path d="M4 11.500 12 4.500l8 7V19a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19zM9.500 20.500V14h5v6.500"/>', games:'<rect x="3.500" y="3.500" width="7" height="7" rx="2"/><rect x="13.500" y="3.500" width="7" height="7" rx="2"/><rect x="3.500" y="13.500" width="7" height="7" rx="2"/><path d="M17 13.500v7M13.500 17h7"/>', live:'<path d="M3 12h4l2.500-6.500 4.500 13L16.500 12H21"/>', me:'<circle cx="12" cy="8" r="4.300"/><path d="M4 20.500c.8-4.300 3.700-6.500 8-6.500s7.200 2.200 8 6.500"/>',
    search:'<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 20.500 20.500"/>', chat:'<path d="M4 5.500h16v11h-8.500L7 20.500v-4H4z"/>', cam:'<path d="M4.500 7.500h3L9 5h6l1.500 2.500h3A1.500 1.500 0 0 1 21 9v9a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18V9a1.500 1.500 0 0 1 1.500-1.500z"/><circle cx="12" cy="13" r="3.700"/>', bolt:'<path d="M13 3 5 13.500h6L10.500 21 19 10h-6.200z"/>', info:'<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 7.800v.2"/>', star:'<path d="m12 4 2.500 5.200 5.700.7-4.200 3.900 1.100 5.600L12 16.600l-5.100 2.800L8 13.800 3.800 9.900l5.700-.7z"/>', plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', tv:'<rect x="3.500" y="6" width="17" height="11.500" rx="2.500"/><path d="M8.500 20.500h7"/>', gear:'<circle cx="12" cy="12" r="3.200"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800"/>', copy:'<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.500"/><path d="M15.500 5.500a2 2 0 0 0-2-2H6A2.500 2.500 0 0 0 3.500 6v7.500a2 2 0 0 0 2 2"/>', cards:'<rect x="3.500" y="6.500" width="11.500" height="14" rx="2.600"/><path d="M8.500 3.500h8.500a3 3 0 0 1 3 3v10.500"/>', bell:'<path d="M12 4.200a5.600 5.600 0 0 0-5.600 5.600c0 4.200-1.400 5.300-2.200 6.700h15.600c-.8-1.400-2.200-2.500-2.200-6.700A5.600 5.600 0 0 0 12 4.200zM12 2.500v1.700M9.800 19.300a2.300 2.300 0 0 0 4.400 0"/>', dice:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.700 8.700v.1M15.300 15.300v.1M12 12v.1M15.300 8.700v.1M8.700 15.300v.1"/>',
  };
  const ico = AR.ico = (k, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", TRI[k] ? "0 0 12 12" : "0 0 24 24"); s.setAttribute("class", (TRI[k] ? "tri" : "ico") + (cls ? " " + cls : "")); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.innerHTML = TRI[k] || INK[k] || ""; return s; };
  const RED = /(exiled|exile)/i;
  AR.loud = (node, t) => { String(t).split(RED).forEach(x => { if (x) node.append(RED.test(x) ? el("em", null, x) : x); }); return node; };
  /* How wide a name is in the headline face, so a long one gets smaller and stays on one line. Hundredths of the letter size; a letter not here is 42. */
  const WIDE = {A:43,B:41,C:32,D:41,E:34,F:31,G:41,H:43,I:22,J:27,L:31,M:63,N:44,P:41,S:37,T:35,W:68,X:43,Y:40,Z:37," ":14,".":24,"-":26,"'":21,"’":21,"@":61,"+":44,0:40,1:29,2:39,3:37,4:39,5:39,6:39,7:36,8:40,9:39};
  AR.big = (cls, t) => { const n = el("b", "big" + (cls ? " " + cls : ""), t); n.style.setProperty("--em", (Math.max(1, [...String(t).toUpperCase()].reduce((s, c) => s + (WIDE[c] || 42), 0) / 100)).toFixed(2)); return n; };
  /* A page nobody touched yet may not. Android vibrates. An iPhone has no vibrate, but a switch that flips gives one tick (iOS 18 and up), so a hidden one flips. Anywhere else that does nothing */
  let flip = null, inFlip = false; const tock = () => { if (inFlip) return; if (!flip){ flip = document.createElement("label"); flip.hidden = true; flip.style.display = "none"; flip.setAttribute("aria-hidden", "true"); const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1; flip.append(i); flip.addEventListener("click", e => e.stopPropagation()); document.head.append(flip); } inFlip = true; try { flip.click(); } finally { inFlip = false; } };
  AR.buzz = ms => { try { if (calm || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; if (navigator.vibrate) navigator.vibrate(ms); else if (/iPhone/.test(navigator.userAgent)) tock(); } catch (_) {} };
  AR.plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
  AR.first = n => String(n || "").split(" ")[0];
  AR.names = (list, max) => { const a = max && list.length > max ? list.slice(0, max - 1).concat((list.length - max + 1) + " more") : list; return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; };
  AR.pct = p => p > 0 && p < .01 ? "<1%" : p < 1 && p > .99 ? ">99%" : Math.round(p * 100) + "%";
  const numF = new Intl.NumberFormat("en-US"); AR.num = n => numF.format(Number(n));
  /* What a button says out loud when the words on it are cut short for the eye. Not an aria-label: that has to repeat the short words letter by letter. So the short ones are only seen, the long ones only heard. */
  AR.spoken = (n, words) => { n.removeAttribute("aria-label"); [...n.children].forEach(k => k.classList.contains("sr") ? k.remove() : k.setAttribute("aria-hidden", "true")); const s = el("span", "sr", words); s.setAttribute = (k, v) => { if (k !== "aria-hidden") Element.prototype.setAttribute.call(s, k, v); }; n.append(s); return n; };      /* it can not be hidden: knockout.js does the same by hand afterwards, and the two get along */
  AR.odds = n => n === null || n === undefined ? "" : (n > 0 ? "+" : "−") + Math.abs(n);

  /* ---------- time. On the reader's own clock. A window ("Sunday early") is named by the kickoff in New York, the way everybody says it ---------- */
  const NY = "America/New_York", F = (o, l) => { let f = null; const one = () => f || (f = new Intl.DateTimeFormat(l || "en-US", o)); return {format:d => one().format(d), formatToParts:d => one().formatToParts(d)}; }, dayF = F({weekday:"long"}), dyF = F({weekday:"short"}), timeF = F({hour:"numeric", minute:"2-digit"}), dateF = F({month:"long", day:"numeric"}), nyF = F({timeZone:NY, weekday:"long", hour:"numeric", hourCycle:"h23"}), nyDay = F({timeZone:NY, year:"numeric", month:"2-digit", day:"2-digit"}, "en-CA");      /* a clock costs a slow phone a few milliseconds, so each is made when somebody asks for it */
  let zone = null; Object.defineProperty(AR, "ZONE", {enumerable:true, get:() => zone === null ? zone = (() => { const say = n => { try { return F({timeZoneName:n}).formatToParts(new Date()).find(p => p.type === "timeZoneName").value; } catch (_) { return ""; } }; return say("shortGeneric") || say("short").replace(/^([ECMP])[SD]T$/, "$1T"); })() : zone, set:v => { zone = v; }});
  const time = AR.time = iso => timeF.format(new Date(iso)).toLowerCase().replace(/\s/g, " ").replace(":00", "");
  AR.when = iso => { const d = new Date(iso), far = d - AR.now() > 6 * 864e5; return dayF.format(d) + (far ? ", " + dateF.format(d) + "," : "") + " " + time(iso); };
  AR.whenZ = iso => AR.when(iso) + (AR.ZONE ? " " + AR.ZONE : "");
  AR.short = iso => dyF.format(new Date(iso)) + " " + time(iso);                                     /* "Sun 10 am" */
  AR.near = (iso, mid) => { const d = new Date(iso), n = new Date(AR.now()), k = x => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5, q = k(d) - k(n), w = q === 0 ? d.getHours() > 16 ? "Tonight" : "Today" : q === 1 ? "Tomorrow" : ""; return !w ? AR.short(iso) : (mid ? w.toLowerCase() + " at " : w + " ") + time(iso); };      /* "Tonight 7:30 pm", "Today 1 pm", "Tomorrow 8:15 pm", else "Sun 10 am". mid: in the middle of a sentence, "tonight at 7:30 pm". Never in a link or a picture for the chat: a day later it is wrong */
  AR.date = iso => dateF.format(new Date(iso));
  AR.windowOf = iso => { const p = nyF.formatToParts(new Date(iso)), at = k => p.find(x => x.type === k).value, hr = Number(at("hour")); return at("weekday") + (hr < 12 ? " morning" : hr < 15 ? " early" : hr < 19 ? " late" : " night"); };
  AR.day = ms => { const at = new Date(ms || AR.now()), d = nyDay.format(at); return Number(nyF.formatToParts(at).find(x => x.type === "hour").value) < 4 ? new Date(Date.parse(d + "T12:00:00Z") - 864e5).toISOString().slice(0, 10) : d; };      /* the daily games turn over at 4 am in New York, by the clock on the wall like on the server. "Four hours ago" is an hour off in the two nights the clocks change */
  AR.nextDay = () => { let t = AR.now(); const d = AR.day(t); t -= t % (15 * MIN); for (let i = 0; i < 100; i++){ t += 15 * MIN; if (AR.day(t) !== d) return new Date(t).toISOString(); } return new Date(t).toISOString(); };
  /* Who plays at this time of the year. The NFL starts on the Thursday after Labor Day and ends on the second Sunday of February. The NBA rests from the end of June to October, and for a few days around the third Sunday of February.
     AR.off("nfl") is "" while a league is on, else one line that says when it is back. AR.rest() is the line for a page with nothing to play in it: "" on an ordinary quiet day, then the page has its own words */
  const nth = (y, m, wd, n) => new Date(Date.UTC(y, m, 1 + (wd - new Date(Date.UTC(y, m, 1)).getUTCDay() + 7) % 7 + n)).toISOString().slice(0, 10), year = () => { const t = AR.day(), y = Number(t.slice(0, 4)); return {t, y, bowl:nth(y, 1, 0, 7), kick:nth(y, 8, 1, 2)}; }, back = y => y.t < y.y + "-09-01" ? "in September" : "in a few days";      // the league names the day in May, and it is not always a Thursday
  AR.off = lg => { const y = year(); return lg === "nba" ? y.t > y.y + "-06-24" && y.t < y.y + "-10-19" ? "The NBA is back in October." : "" : y.t > y.bowl && y.t < y.kick ? "Football is back " + back(y) + "." : ""; };
  AR.rest = () => { const y = year(), nfl = AR.off("nfl"); return !nfl ? "" : AR.off("nba") ? "Nobody plays right now. Football is back " + back(y) + ", the NBA in October." : y.t >= nth(y.y, 1, 0, 12) && y.t <= nth(y.y, 1, 0, 17) ? "The NBA is on its All Star break. New ones come up when it is over." : ""; };
  const two = n => String(n).padStart(2, "0"), clocks = new Set();
  AR.left = ms => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400); return d ? d + "d " + Math.floor(s / 3600) % 24 + "h" : (s >= 3600 ? Math.floor(s / 3600) + ":" + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ":" + two(s % 60); };
  AR.count = (n, iso, done) => { const c = {n, t:Date.parse(iso), done}; n.setAttribute("aria-hidden", "true"); n.textContent = AR.left(c.t - AR.now()); clocks.add(c); return n; };
  setInterval(() => { if (document.hidden) return; clocks.forEach(c => { if (!c.n.isConnected){ if (c.seen) clocks.delete(c); return; } c.seen = true; const ms = c.t - AR.now(), t = AR.left(ms); if (c.n.textContent !== t) c.n.textContent = t; if (ms <= 0){ clocks.delete(c); if (c.done) c.done(); } }); }, 1000);

  /* ---------- a line that is slow, dead or lies. A question that fails is asked once more after a moment. One that is silent for 6 seconds gets a second one
     beside it, and the first answer counts (trains, lifts). After 12 seconds it ends with a sentence, whatever happens. once: never ask twice, for whatever changes something ---------- */
  const patient = AR.patient = (ask, o) => new Promise((ok, no) => {
    let tries = o && o.once ? 1 : 2, on = 0, said = null, over = false; const wait = [], end = (fn, x) => { if (over) return; over = true; wait.forEach(clearTimeout); fn(x); };
    const go = () => { if (over || !tries) return; tries--; on++; ask(!tries).then(x => end(ok, x), e => { on--; said = e; if ((e && e.status >= 400 && e.status < 500) || navigator.onLine === false || (!tries && !on)) end(no, e); else if (tries) wait.push(setTimeout(go, 700)); }); };
    wait.push(setTimeout(() => { const away = !(o && (o.late || o.once)) && navigator.onLine !== false && EX.house; if (away && !said && o && o.fn) EX.house.bad(o.fn); end(no, said || (away ? EX.house.error(0, false, o && o.fn) : new Error((o && o.late) || "That took too long. Check your internet and try again."))); }, (o && o.ms) || 12e3), setTimeout(() => { if (!EX.house || !EX.house.sick()) go(); }, 6e3)); go();      /* a full house: no second one beside it */
  });
  /* Scores that stop coming: when did each question get its last answer? shell.js says so in a small bar, once the numbers on the page are old. A page does nothing for it. */
  const heard = AR.heard = new Map(), listen = (k, p) => { p.then(() => { heard.set(k, Date.now()); dispatchEvent(new CustomEvent("exile:heard", {detail:k})); }, e => { if (heard.has(k) && !(e && e.status >= 400 && e.status < 500)) dispatchEvent(new CustomEvent("exile:quiet", {detail:k})); }); return p; };
  /* What is the same for everybody waits close by: api/sports.js on our own address asks once for all of us and Vercel keeps the answer (config.js, "near"). Only the first try goes there.
     It says nothing useful, or is not there? Then this visit asks the source itself from now on, like every other address than joinexile.com always does. */
  let near = /(^|\.)joinexile\.com$/.test(location.hostname) && window.EXILE && window.EXILE.near || ""; try { if (sessionStorage.getItem("exile_far")) near = ""; } catch (_) {}
  /* A page may send its first question from its head, before one script is here (index.html, knockout.html): window.EARLY = {"a=boards": a fetch, '{"action":"load","code":"..."}': a fetch}.
     The answer is taken over once, by whoever asks the same thing first. Nothing useful in it: the question goes out again, the normal way */
  const early = k => { const E = window.EARLY, p = E && E[k]; if (p) delete E[k]; return p || null; };
  const HS = EX.house || {left:() => 0, bad(){}, good(){}, error:() => new Error("That did not load. Try again.")};      /* a full house: app.js knows how long a question waits */
  const byNear = async (q, signal) => {
    const fn = /^a=boards?(&|$)/.test(q) ? "knockout" : "sports";
    let r, out = null; try { r = await (early(q) || fetch(near + "?" + q, {signal})); } catch (_) { return null; } try { out = await r.json(); } catch (_) {}
    if (r.headers.get("x-exile-source") === "down" && (r.status === 402 || r.status === 429 || r.status >= 500)){ HS.bad(fn, r.status); return null; }      /* the copy is fine, the source behind it is not: this visit stays with the copy */
    if (r.ok && out && out.now){ HS.good(fn); out.made = out.now; const age = (Number(r.headers.get("age")) || 0) + (r.at ? (Date.now() - r.at) / 1e3 : 0); if (age > 0) out.now = new Date(Date.parse(out.now) + age * 1e3).toISOString(); return out; }      /* it was written down a moment ago: the time it says moves along */
    if (r.status === 404 && out && out.error) throw Object.assign(new Error(out.error), {status:404});
    if (signal && signal.aborted) return null; near = ""; try { sessionStorage.setItem("exile_far", "1"); } catch (_) {} return null;
  };
  const allSame = async b => { const k = Object.keys(b).filter(x => b[x] !== undefined && b[x] !== null).sort().join(); return k === "action" && b.action === "lines" ? "a=boards" : /^action(,sport)?$/.test(k) && b.action === "load" && !await EX.token().catch(() => "x") ? "a=board&league=" + (b.sport === "nba" ? "nba" : "nfl") : ""; };      /* the open boards, and the knockout of somebody who is not logged in */
  /* ---------- a member's page that stays open while games are on. The numbers on the board are the same for everybody and wait close by. What only the server can say (who is out, who is in danger, what the others
     picked) is asked again when it can have changed: a line is decided, a game begins or ends, the chances have moved (now.p, the very numbers the server works out the danger from), it is another board, or it was five
     minutes ago. In between its last word stands, with the new numbers next to it. Nothing about a person is ever worked out here ---------- */
  const own = new Map(), whose = async b => { const t = await EX.token().catch(() => null); return t ? [t.slice(-32), b.sport || "nfl", b.group || ""].join(" ") : ""; }, ASK_AGAIN = 5 * MIN;
  const news = (S, d) => {
    const a = S.board, b = d.board, same = (x, y) => JSON.stringify(x) === JSON.stringify(y); if (!a || !b || a.id !== b.id || a.status !== b.status || b.status !== "open" || a.lines.length !== b.lines.length || !same(a.tie.result, b.tie.result)) return true;
    const t0 = Date.parse(S.now), t1 = Math.max(AR.now(), Date.parse(d.now)), begun = x => { const t = Date.parse(x); return t > t0 && t <= t1; }; if ([a.first_at, a.shut_at, b.shut_at, a.tie.starts].some(begun)) return true; let far = 0;
    return b.lines.some((l, i) => { const o = a.lines[i], x = o.now, y = l.now; if (o.id !== l.id || o.line !== l.line || o.starts !== l.starts || !same(o.result, l.result) || !same(o.off, l.off) || !x !== !y || begun(l.starts)) return true; if (!y) return false; const p = Math.abs((Number(y.p) || 0) - (Number(x.p) || 0)); far += p; return x.state !== y.state || !x.p !== !y.p || p >= .1 || far >= .25; });
  };
  const lately = async b => {
    const k = b.code ? "" : await whose(b), had = k && own.get(k); if (!had || Date.now() - had.at > (AR.now() >= had.first ? ASK_AGAIN : 100e3)) return null;      /* before the first game somebody picks every minute: that is asked for as often as ever */
    const S = JSON.parse(had.text), t = Date.now(), again = {now:new Date(AR.now()).toISOString(), board:JSON.parse(had.board), next:S.next}; if (t - had.look < 50e3) return news(S, again) ? null : Object.assign(S, again);      /* the numbers move once a minute: more looks than that show nothing new */
    const d = await byNear("a=board&league=" + (b.sport === "nba" ? "nba" : "nfl")); if (!d) return null; const old = Date.parse(d.made) <= had.made; if (news(S, old ? again : d)) return null;
    had.look = t; if (old) return Object.assign(S, again); had.made = Date.parse(d.made); had.board = JSON.stringify(d.board); return Object.assign(S, {now:d.now, board:d.board, next:d.next});      /* a copy close by can be some seconds older than what I have: then what I have stays */
  };
  const keep = async (b, out) => { const k = b.code || !out || !out.me || !out.board || !out.now || out.board.status !== "open" ? "" : await whose(b); if (k) own.set(k, {at:Date.now(), look:Date.now(), made:Date.parse(out.now), first:Date.parse(out.board.first_at), board:JSON.stringify(out.board), text:JSON.stringify(out)}); return out; };
  const call = EX.call; EX.call = (fn, body, open) => {
    if (fn === "arcade") return call(fn, body, open); const ask = fn === "knockout" && body && /^(lines|load)$/.test(body.action);      /* the arcade has its own patience, in pocket.js */
    if (ask && HS.left(fn)) return Promise.reject(HS.error(1));
    const load = ask && open && near && body.action === "load"; if (fn === "knockout" && !ask && body.action !== "ping") own.clear();      /* I changed something: the next answer is a whole one */
    const p = patient(async again => { if (ask && open && !again){ const e = early(JSON.stringify(body)), r = e && await e.catch(() => null), out = r && r.ok ? await r.json().catch(() => null) : null; if (out && out.now){ if (r.at) out.now = new Date(Date.parse(out.now) + Date.now() - r.at).toISOString(); return out; } }
      if (near && ask && open && !again){ const q = await allSame(body), out = q ? await byNear(q) : null; if (out) return out; } if (load && !again){ const out = await lately(body).catch(() => null); if (out) return out; } const out = await call(fn, body, open); return load ? keep(body, out).catch(() => out) : out; }, ask ? null : {once:true, ms:20e3, late:"That took too long. Reload the page to see if it went through."}); return ask ? listen("knockout " + body.action, p) : p;
  };

  /* ---------- three picks that could not go up because the house was full. They wait on this phone and go up by themselves, from whatever page is open, as long as their board takes them. Each time it waits longer. Did
     the first try get through after all, or is the board another one by now? Then nothing is sent. The server decides what counts, like always ---------- */
  const LATER = "ko_later"; let lateT = 0, lateN = 0; const lateGo = ms => { clearTimeout(lateT); if (AR.store.get(LATER)) lateT = setTimeout(lateUp, ms); };
  AR.later = x => { AR.store.set(LATER, Object.assign({at:Date.now()}, x)); EX.me().then(u => { const l = AR.store.get(LATER); if (l && u) AR.store.set(LATER, Object.assign(l, {who:u.id})); }).catch(() => {}); lateN = 0; lateGo(Math.max(12e3, HS.left("knockout")) + 1e4 * Math.random()); };
  const lateUp = async () => {
    const x = AR.store.get(LATER); if (!x) return; const drop = say => { AR.store.set(LATER, null); if (say) AR.toast(say, true); }, more = x.sport === "nba" ? {sport:"nba"} : {}; if (Date.now() - x.at > 2880 * MIN) return drop(); const u = await EX.me().catch(() => null); if (!u || x.who && x.who !== u.id) return lateGo(6e4);      /* nobody is logged in, or somebody else on the same phone: these three are not theirs */
    try {
      const d = await EX.call("knockout", Object.assign({action:"load"}, more, x.group ? {group:x.group} : {})); if (!d.board || d.board.id !== x.b || d.board.status !== "open") return drop("Your 3 could not go up in time. There is a new board."); const had = d.me && d.me.picks || [], as = l => l.map(p => p.l + p.s).sort().join();
      if (!(had.length && (!x.swap || as(had) === as(x.picks)))) await EX.call("knockout", Object.assign({action:"save", board:x.b, picks:x.picks, guess:x.guess}, more, x.group ? {group:x.group} : {}, x.name ? {name:x.name} : {}));
      AR.store.set(LATER, null); const k = "ko_picks" + (x.sport === "nba" ? "_nba" : ""), q = AR.store.get(k); if (q && q.b === x.b && as(q.picks || []) === as(x.picks)) AR.store.set(k, null); AR.toast("Your 3 are in. Thanks for waiting."); document.dispatchEvent(new Event("visibilitychange"));      /* every page asks again when it comes back into view */
    } catch (e) { if (!e.status || e.status === 401 || e.status >= 500 || e.status === 429){ lateN++; lateGo(Math.max(HS.left("knockout"), Math.min(6e5, 15e3 * 2 ** lateN) * (.6 + .4 * Math.random())) + 1e4 * Math.random()); } else drop(e.message); }
  };
  lateGo(4e3 + Math.random() * 6e3);

  /* ---------- the sports function: players, teams, scores, lines ---------- */
  const kept = new Map(), idle = d => { const g = d.games || []; return g.some(x => x.state === "in") ? 0 : Date.now() + Math.min(3 * MIN, Math.min(...g.filter(x => x.state === "pre").map(x => Date.parse(x.starts) || 0)) - AR.now() - 9e4); };      /* scores of a league in which nobody plays: they stand still until a minute and a half before the next game. A page may ask every 20 seconds, the question goes out every three minutes. Every request counts at Vercel (one million a month) */
  AR.api = async (a, params, fresh) => {
    const q = new URLSearchParams(Object.assign({a}, params || {})); q.set("forceFunctionRegion", "us-east-1"); const key = q.toString(), had = kept.get(key);
    if (had && Date.now() - had.at < (fresh || 12e3)) return had.p; if (had && a === "scores" && !(fresh < 6e3) && Date.now() < had.idle){ had.out.now = new Date(AR.now()).toISOString(); heard.set(a, Date.now()); return had.p; } if (HS.left("sports")) throw HS.error(1, false, "sports");
    const cut = window.AbortController ? new AbortController() : null, p = patient(async again => {
      const signal = cut ? cut.signal : undefined; let r, out = near && !again ? await byNear(key.replace(/&?forceFunctionRegion=[^&]*/, ""), signal) : null;
      if (!out){
        if (HS.left("sports")) throw HS.error(1, false, "sports");
        try { r = await fetch(EX.cfg.url + "/functions/v1/sports?" + key, {signal, cache:again ? "no-store" : "default"}); } catch (_) { if (navigator.onLine !== false && !(signal && signal.aborted)){ HS.bad("sports"); throw HS.error(0, false, "sports"); } throw new Error("No connection. Check your internet and try again."); }
        try { out = await r.json(); } catch (_) {}
        if (r.status === 402 || r.status >= 500 || (r.status === 429 && !(out && out.error))){ HS.bad("sports", r.status); throw HS.error(r.status, false, "sports"); } if (r.ok) HS.good("sports");
        if (!r.ok || !out) throw Object.assign(new Error((out && out.error) || "That did not load. Try again."), {status:r.ok ? 0 : r.status});
      }
      if (out.now && (a === "scores" || a === "lines" || (a === "game" && out.game && out.game.state !== "post"))){ const d = Date.parse(out.now) - Date.now(); AR.skew = Math.abs(d) > 20 * MIN ? d : 0; } return out;      /* a game that is over stays in the phone for an hour: its time is no clock */
    }, {fn:"sports"});
    const mem = {at:Date.now(), p}; kept.set(key, mem); if (a === "scores") p.then(d => { mem.out = d; mem.idle = idle(d); }, () => {}); if (/^(scores|game|lines)$/.test(a)) listen(a, p); p.then(() => cut && cut.abort(), () => { kept.delete(key); if (cut) cut.abort(); }); return p;
  };

  /* ---------- a line from the boards ---------- */
  const SHORT = {"passing yards":"pass yards", "rushing yards":"rush yards", "receiving yards":"rec yards", "TD passes":"pass TDs", "rushing + receiving yards":"rush + rec yards", "kicking points":"kick points", "points + rebounds + assists":"pts + reb + ast"};
  /* n: how many of them, so that it says "1 catch" and not "1 catches" */
  AR.stat = (s, n) => { const w = SHORT[s] || s; return n === 1 && w && !/\+/.test(w) ? w.replace(/ches$/, "ch").replace(/s$/, "") : w; };
  AR.view = l => {
    const g = l.league || "nfl", t = l.teams && l.teams[0] ? l.teams : String(l.game || " at ").split(" at ").map(x => ART.abbr(x, g)), c = l.card, at = l.past || AR.near(l.starts), v = {g, t, at, num:String(l.line), tag:t.join(" @ "), vs:""};
    if (l.kind === "prop"){ const k = l.who.indexOf(" "), mine = (c && c.t) || "", home = mine === t[1]; return Object.assign(v, {first:k < 0 ? "" : l.who.slice(0, k), last:k < 0 ? l.who : l.who.slice(k + 1), mine, no:c ? c.n : "", tag:mine ? mine + (c.pos ? " · " + c.pos : "") : v.tag, vs:mine ? (home ? "vs " + t[0] : "@ " + t[1]) : "", stat:AR.stat(l.what)}); }
    if (l.kind === "total") return Object.assign(v, {first:"Both teams", last:t.join(" @ "), mine:"", stat:"total points", tag:"Total", vs:""});
    const by = /\d+/.exec(l.what || ""), mine = ART.abbr(l.who, g); return Object.assign(v, {first:"The", last:l.who, mine, num:by ? by[0] + "+" : "Win", stat:by ? "point win" : "", pre:by ? "win by" : "", tag:mine, vs:t.includes(mine) ? (mine === t[1] ? "vs " + t[0] : "@ " + t[1]) : l.game});      /* read top down: The Saints win by 3+? Yes or no */
  };
  AR.word = (l, s) => l.kind === "spread" ? (s === "a" ? "Yes" : "No") : s === "a" ? "Over" : "Under";
  AR.mark = (l, s) => ico(l.kind === "spread" ? (s === "a" ? "check" : "x") : s === "a" ? "up" : "down");
  AR.say = (l, s) => l.kind === "spread" ? l.who + (s === "a" ? " " : " don't ") + l.what : l.who + (s === "a" ? " over " : " under ") + l.line + " " + l.what;
  AR.shut_ = l => Date.parse(l.starts) <= AR.now() || !!l.now || !!l.off || !!l.result;                 /* closed to new picks: the server says no by the same four */
  AR.dye = (n, t, g, t2) => { const c = ART.team(t || "", g); ART.paint(n, c); if (t2 !== undefined) n.style.setProperty("--d1", ART.team(t2 || "", g).c1); return n; };
  AR.pic = (l, name) => {
    const v = AR.view(l), n = el("span", "pic");
    if (l.kind === "prop" && (v.mine || !v.t[0])) n.append(ART.jersey(v.mine, v.no, v.g, name)); else if (l.kind !== "spread"){      /* a new board knows the teams first and the shirts minutes later: both helmets until then */ n.classList.add("is-two"); n.append(ART.mark(v.t[0], v.g), ART.mark(v.t[1], v.g, true)); } else n.append(ART.mark(v.mine, v.g));
    return n;
  };
  const art = (l, cls, name) => { const v = AR.view(l), two = l.kind !== "spread" && !v.mine && !!v.t[0], a = h("span", "kc__art" + (two ? " is-two" : "") + (cls ? " " + cls : ""), AR.pic(l, name)); AR.dye(a, two ? v.t[0] : v.mine, v.g, two ? v.t[1] : undefined); a.dataset.t = two ? "" : v.mine; return a; };
  AR.art = art;
  AR.spark = (last, line) => { const m = Math.max(line * 1.3, ...last.map(x => x.v), 1), n = el("span", "spark"); n.setAttribute("aria-hidden", "true"); n.style.setProperty("--at", Math.min(100, line / m * 100) + "%"); last.forEach(x => { const i = el("i", x.v > line ? "is-up" : ""); i.style.height = Math.max(8, x.v / m * 100) + "%"; n.append(i); }); return n; };
  AR.bars = (last, line) => {      /* his last games against the line. Every bar has its number on it, so the color is never the only sign */
    const m = Math.max(line * 1.25, ...last.map(x => x.v), 1), n = el("div", "bars" + (last.length > 7 ? " is-many" : "")); n.dataset.line = line; n.style.setProperty("--at", line / m * 78 + "%"); n.setAttribute("role", "img"); n.setAttribute("aria-label", "Last games: " + last.map(x => x.v + (!x.o ? "" : x.o[0] === "@" ? " at " + x.o.slice(1) : " against " + x.o)).join(", ") + ". The line is " + line + ".");
    last.forEach((x, k) => { const i = el("i"), s = h("span", x.v > line ? "is-up" : "", el("b", null, String(x.v)), i, el("small", null, x.o || "")); i.style.height = Math.max(0, x.v) / m * 78 + "%"; i.style.animationDelay = k * 50 + "ms"; n.append(s); }); return n;
  };

  /* a team or a whole game has no last five. The same spot says what counts, for somebody who has never seen a spread */
  const rule_ = l => { const n = l.kind === "total" ? Math.floor(l.line) + 1 : l.kind === "spread" ? Number((/\d+/.exec(l.what || "") || [0])[0]) : -1; return n < 0 || n !== n ? null : h("span", "kc__form kc__rule", l.kind === "total" ? n + " or more is over" : n > 1 ? "By " + (n - 1) + "? That's a no." : "Any win counts."); };
  /* One player card. o.side: "a", "b" or null. o.pick(line, side, card): what a tap on a side does. o.locked: the picked side can not change. o.i: its place, for the entrance. o.wide */
  const whenL = l => l.past || AR.whenZ(l.starts);      /* l.past: a night that is played again (tonight-old.js) says when it was */
  AR.card = (l, o) => {
    const v = AR.view(l), s = o.side || null, shut = AR.shut_(l), c = h("article", "kc" + (l.kind === "total" ? " is-two" : "") + (s ? " is-on" : "") + (shut ? " is-shut" : "") + (o.wide ? " is-wide" : "")); c.dataset.l = o.key || l.id; c.style.setProperty("--i", o.i || 0);
    const last = l.card && l.card.last || [], ups = last.filter(x => x.v > l.line).length, top = btn("", "kc__top", () => AR.peek(l, o));
    const says = (l.kind === "prop" ? l.who + ", " + l.line + " " + l.what : l.label + (l.kind === "total" ? ", " + l.line : "")) + ". " + l.game + ", " + whenL(l) + ". See more";
    const nm = AR.big("kc__name", v.last), a = art(l); a.append(el("span", "kc__tag", v.tag));
    top.append(a, h("span", "kc__in", el("span", "kc__first", v.first), nm, h("span", "kc__vs", v.vs, v.vs ? " · " : "", v.at), h("span", "kc__line", v.pre ? el("span", null, v.pre) : null, el("b", null, v.num), v.stat && !v.pre ? el("span", null, v.stat) : null), last.length ? h("span", "kc__form", el("span", null, "Last " + last.length), AR.spark(last, l.line), el("span", null, ups + " over")) : rule_(l))); AR.spoken(top, says);
    const go = el("div", "kc__go");
    if (shut && !s) go.append(el("span", "kc__shut", l.off === "out" ? "Closed. He may not play." : l.off ? "Closed. The line moved." : l.result ? "Finished" : "Started"));
    else ["a", "b"].forEach(x => { const k = btn("", "kb", () => o.pick && o.pick(l, x, c)); k.dataset.l = o.key || l.id; k.dataset.s = x; k.append(AR.word(l, x), AR.mark(l, x)); k.setAttribute("aria-pressed", String(s === x)); k.setAttribute("aria-label", l.label + ". " + l[x]); k.disabled = shut; go.append(k); });
    const ok = h("span", "kc__ok", ico("check")); c.append(top, go, el("span", "kc__foil"), ok); tilt(c); return c;
  };
  /* A card that leans toward the mouse. Phones and people who asked for less motion get a card that lies still. */
  const MOUSE = matchMedia("(hover:hover) and (pointer:fine)"), tilt = AR.tilt = c => { if (CALM.matches || !MOUSE.matches) return; c.addEventListener("pointermove", e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty("--ry", (x - .5) * 9 + "deg"); c.style.setProperty("--rx", (.5 - y) * 7 + "deg"); c.style.setProperty("--mx", x * 100 + "%"); c.style.setProperty("--my", y * 100 + "%"); }); c.addEventListener("pointerleave", () => { c.style.setProperty("--ry", "0deg"); c.style.setProperty("--rx", "0deg"); }); };
  /* The pop out behind a card: the shirt up close, his last games against the line, and the same two buttons, bigger. o.void: what a line without a result means here */
  const HALF = "Counts as half a hit.", VOID = {knockout:HALF, group:HALF, island:HALF, slips:"It drops out, your slip plays on.", streak:"Your streak stays the same.", any:"Half a hit in the knockout. A slip plays on without it."};
  AR.peek = (l, o) => {
    o = o || {}; const v = AR.view(l), last = l.card && l.card.last || [], ups = last.filter(x => x.v > l.line).length, s = o.side ? o.side : o.sideOf ? o.sideOf() : null, shut = AR.shut_(l), n = l.now, kids = [art(l, "peek kart", l.kind === "prop" && l.card ? v.last.replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "") : "")];
    const t = ART.team(v.mine, v.g), g = l.game.split(" at ");
    kids.push(el("p", "sub", l.kind === "prop" ? (v.mine ? t.nick + (l.card.pos ? " " + l.card.pos : "") + (l.card.n ? ", number " + l.card.n : "") + ". " : "") + l.game + ", " + whenL(l) + "." : l.kind === "total" ? "Every point both teams score, added up. " + whenL(l) + "." : l.game + ", " + whenL(l) + ". " + l.who + " have to " + l.what + "."));
    if (o.pick && !shut && l.kind !== "spread") kids.push(h("p", "sub", "Over: ", el("b", null, Math.floor(+l.line + 1) + " or more"), ". Under: ", el("b", null, Math.ceil(+l.line - 1) + " or less"), "."));      /* the two words in plain numbers, for somebody who has never heard them */
    if (n || l.result) kids.push(h("p", "tag2" + (l.result && l.result !== "void" ? " tag2--hit" : ""), !l.result ? el("i", "livedot") : null, l.result === "void" ? (l.why || "No result") + ". " + (o.void || VOID[location.pathname.slice(1)] || VOID.any) : n && n.v !== null && n.v !== undefined ? n.v + " " + AR.stat(l.what || "", n.v) + (l.result ? ". Final." : " so far. " + EX.clock(n.clock)) : (n && n.text) || "Finished"));
    if (last.length) kids.push(h("h3", null, "Last " + last.length + " games"), AR.bars(last, l.line), h("p", "sub", "Over " + l.line + " in ", el("b", null, ups + " of " + last.length), l.card.avg !== null && l.card.avg !== undefined ? ". Averages " + l.card.avg + " this season." : "."));
    if (l.pid) { const a = h("a", "linkbtn", "Everything about " + l.who); a.href = "/player?id=" + encodeURIComponent(l.pid) + "&league=" + v.g; kids.push(a); }
    if (o.pick && !shut){ const go = h("div", "kc__go" + (s ? " is-on" : "")); go.style.padding = "18px 0 6px"; ["a", "b"].forEach(x => { const k = btn("", "kb kb--xl", () => { AR.shut(); o.pick(l, x, null); }); k.append(AR.word(l, x) + " ", l.kind === "spread" ? "" : el("small", null, String(l.line)), AR.mark(l, x)); k.setAttribute("aria-pressed", String(s === x)); k.setAttribute("aria-label", l.label + ". " + l[x]); go.append(k); }); kids.push(go); }
    return AR.sheet(l.kind === "total" ? g[0] + " at " + g[1] : l.who + (l.kind === "prop" ? "" : ""), ...kids);
  };

  /* The slip. o: {picks:[{l:line, s}], need, max, word, ready, go, drop(line), title, extra, tease}. word: what the big button says.
     tease: while picks are missing the button stays alive and a tap calls this (scroll to the first card, say). Without it the button is off until ready. */
  AR.tray = (n, o) => {
    const seats = el("div", "kslots");
    for (let i = 0; i < Math.max(o.max || o.need, o.picks.length); i++){
      const p = o.picks[i]; if (!p){ seats.append(h("span", "kslot", el("b", null, String(i + 1)), el("span", "kslot__t", i === o.picks.length ? "Tap over or under" : "Open seat"))); continue; }
      const v = AR.view(p.l), stuck = p.stuck, b = btn("", "kslot is-on" + (o.fresh === p.l ? " is-in" : ""), () => !stuck && o.drop && o.drop(p.l)); AR.dye(b, v.mine || v.t[0], v.g); b.dataset.l = p.key || p.l.id;
      b.append(p.l.kind === "prop" && v.mine ? ART.jersey(v.mine, v.no, v.g) : ART.mark(v.mine || v.t[0], v.g), h("span", "kslot__s", stuck ? ico("lock") : AR.mark(p.l, p.s)), h("span", "kslot__t", el("b", null, v.last), el("small", null, p.l.kind === "spread" ? (p.s === "a" ? "Win" : "Don't win") + (/\d/.test(v.num) ? " by " + v.num : "") : AR.word(p.l, p.s) + " " + p.l.line + " " + v.stat)), h("span", "kslot__x", stuck ? null : ico("x"))); AR.spoken(b, AR.say(p.l, p.s) + (stuck ? ". Started" : ". Take it off")); seats.append(b);
    }
    const t = el("span", "sr kbar__n", o.ready ? "" : o.word); t.setAttribute("role", "status"); const go = btn(o.word, "btn" + (o.ready ? " is-go" : o.tease ? " is-tease" : ""), o.ready || !o.tease ? o.go : o.tease); go.id = o.id || "k-lock"; go.disabled = !o.ready && !o.tease;
    n.replaceChildren(h("div", "kbar__in", h("div", "kbar__h", el("h2", null, o.title || "Your 3"), el("span", "n", o.picks.length + " of " + (o.max || o.need))), seats, o.extra || null, t, go)); return seats;
  };

  /* ---------- moments ---------- */
  /* On top of everything, also of an open pop out (those live in the browser's own top layer, so a high z-index is not enough). */
  const over = AR.over = n => { document.body.append(n); if (n.showPopover && document.querySelector("dialog[open]")){ try { n.popover = "manual"; n.showPopover(); } catch (_) {} } return n; };
  /* Read out loud to whoever does not see it. A voice only reads what changes in a box that was there before, and nothing behind an open pop out: so one box stands in the page, one in the pop out. */
  const voice = at => { const n = el("div", "sr"); n.setAttribute("role", "status"); at.append(n); return n; }, room = voice(document.body); let inner = null;
  AR.speak = t => { const n = AR.open() && inner ? inner : room; n.textContent = ""; setTimeout(() => { n.textContent = t; }, 60); };
  AR.fly = (from, to) => {
    if (CALM.matches || !from || !to || !from.animate) return; const a = from.getBoundingClientRect(), z = to.getBoundingClientRect(); if (!a.width || !z.width) return;
    const n = from.cloneNode(true); n.classList.add("kfly"); n.style.left = a.left + "px"; n.style.top = a.top + "px"; n.style.width = a.width + "px"; n.style.height = a.height + "px"; document.body.append(n);
    const dx = z.left + z.width / 2 - a.left - a.width / 2, dy = z.top + z.height / 2 - a.top - a.height / 2, k = Math.max(.2, z.width / a.width * .84), run = n.animate([{transform:"none"}, {transform:`translate(${dx * .22}px,${Math.min(-34, dy * .1)}px) scale(1.14) rotate(-9deg)`, offset:.32}, {transform:`translate(${dx}px,${dy}px) scale(${k}) rotate(5deg)`, opacity:1, offset:.94}, {transform:`translate(${dx}px,${dy}px) scale(${k})`, opacity:0}], {duration:340, easing:"cubic-bezier(.45,.05,.4,1)"});
    run.onfinish = run.oncancel = () => n.remove();
  };
  AR.confetti = (n, colors) => {
    if (CALM.matches) return; const c = el("canvas", "kconf"), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, x = c.getContext("2d"), C = colors || ["#EAF0FF", "#FFFFFF", "#6C86FF", "#A9BAFF", "#45E7A2"], P = []; c.width = W * k; c.height = H * k; x.scale(k, k); c.setAttribute("aria-hidden", "true");
    for (let i = 0; i < (n || 120); i++) P.push({x:W / 2 + (Math.random() - .5) * W * .3, y:H * .46, vx:(Math.random() - .5) * Math.min(22, W * .034), vy:-(5 + Math.random() * 14), r:Math.random() * 6.3, vr:(Math.random() - .5) * .36, w:5 + Math.random() * 7, h:8 + Math.random() * 9, c:C[i % C.length]});
    over(c); const t0 = performance.now(); let last = t0;
    const step = t => { const d = Math.min(3, (t - last) / 16.7), air = Math.pow(.985, d); last = t; x.clearRect(0, 0, W, H); P.forEach(p => { p.vy += .36 * d; p.vx *= air; p.x += p.vx * d; p.y += p.vy * d; p.r += p.vr * d; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.abs(Math.cos(p.r * 1.7)) * .8 + .2); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); }); if (t - t0 < 2900 && c.isConnected) requestAnimationFrame(step); else c.remove(); }; requestAnimationFrame(step);
  };
  /* The big moment, over everything. Goes away by itself, or on a tap. o: {title, text, art:[nodes], confetti, ms} */
  AR.boom = o => new Promise(done => {
    const n = h("div", "boom", h("div", null, o.art ? h("div", "boom__art", ...o.art) : null, AR.loud(el("strong"), o.title), o.text ? el("p", null, o.text) : null)); n.setAttribute("aria-hidden", "true"); over(n); AR.speak(o.title + ". " + (o.text || "")); const big = n.querySelector("strong"), room = innerWidth - 40; for (let k = 1; k > .38 && big.scrollWidth > Math.min(room, big.clientWidth) + 1; k -= .07) big.style.fontSize = "calc(clamp(3.6rem,18vw,7rem) * " + k.toFixed(2) + ")";      /* a long name gets smaller letters, never a cut word */
    if (o.confetti !== 0) AR.confetti(o.confetti || 120); AR.buzz([18, 40, 30]);
    let gone = false; const bye = () => { if (gone) return; gone = true; n.classList.add("is-off"); setTimeout(() => { n.remove(); done(); }, CALM.matches ? 0 : 240); }; n.addEventListener("click", bye); setTimeout(bye, o.ms || (CALM.matches ? 1300 : 2000));
  });
  AR.roll = (n, from, to, say) => { say = say || (v => String(Math.round(v))); if (CALM.matches || from === to || document.hidden){ n.textContent = say(to); return; } const t0 = performance.now(), ms = 700, step = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); n.textContent = say(from + (to - from) * e); if (k < 1 && n.isConnected !== false) requestAnimationFrame(step); else n.textContent = say(to); }; requestAnimationFrame(step); };

  /* ---------- pop outs. A <dialog> brings most of it: the keyboard stays in, Escape and the back button of an Android close it. The rest is here ---------- */
  let D = null, came = null;
  /* Back to the button that opened it. The browser does that by itself, unless the button was drawn again in the meantime: then to the one that stands there now. */
  const spot = () => { const n = document.activeElement; if (!n || n === document.body) return null; const k = n.closest("[data-l]"); return {n, id:n.id, c:n.classList[0] || "", l:k ? k.dataset.l : null, s:n.dataset.s}; };
  const goHome = () => { if (AR.open()) return; const f = came, a = document.activeElement; came = null; if (!f || (a && a !== document.body)) return; let n = f.n.isConnected ? f.n : f.id ? $(f.id) : null; if (!n && f.l && f.c) n = [...document.getElementsByClassName(f.c)].find(x => { const k = x.closest("[data-l]"); return k && k.dataset.l === f.l && x.dataset.s === f.s; }); if (n) n.focus({preventScroll:true}); };
  /* The page behind stands still: a finger only moves what can move inside the pop out (iPhones pass the rest on to the page). On a phone it is pulled down to close, from the top of what scrolls in it. */
  const rolls = (n, o) => n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(o.overflowY), LOCK = {passive:false, capture:true};
  const lock = e => { for (let n = e.target; n && n !== D && D.contains(n); n = n.parentElement) if (rolls(n, getComputedStyle(n))) return; e.preventDefault(); };
  const hold = d => {
    let x = 0, y = 0, free = null, pull = null, t0 = 0; const move = v => { d.style.transform = v ? "translateY(" + v + "px)" : ""; };
    d.addEventListener("touchstart", e => { free = pull = null; x = e.touches[0].clientX; y = e.touches[0].clientY; t0 = e.timeStamp; }, {passive:true});
    d.addEventListener("touchmove", e => {
      if (!e.cancelable || e.touches.length > 1) return; const dx = e.touches[0].clientX - x, dy = e.touches[0].clientY - y;
      if (free === null){ if (Math.hypot(dx, dy) < 6) return; const side = Math.abs(dx) > Math.abs(dy); free = !!e.target.closest("input,textarea,select"); let down = !free && !side && dy > 0 && innerWidth < 600 && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName); for (let n = e.target; n && n !== d; n = n.parentElement){ const o = getComputedStyle(n), v = rolls(n, o); if ((v && n.scrollTop > 0) || o.touchAction === "none") down = false; free = free || v || (side && n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(o.overflowX)); } if (down) pull = 0; }
      if (pull !== null) move(pull = Math.max(0, dy)); if (pull !== null || !free) e.preventDefault();
    }, {passive:false});
    ["touchend", "touchcancel"].forEach(k => d.addEventListener(k, e => { if (!pull) return; const far = pull > 120 || (pull > 40 && pull / (e.timeStamp - t0) > .4), end = () => { move(0); if (far) AR.shut(); }, from = {transform:d.style.transform}; pull = null; if (CALM.matches || !d.animate) return end(); d.animate([from, {transform:far ? "translateY(100%)" : "none"}], {duration:170, easing:"ease-out"}).onfinish = end; if (!far) move(0); }));
  };
  AR.sheet = (title, ...kids) => {
    if (!D){ D = el("dialog", "pop"); D.id = "ar-sheet"; D.setAttribute("aria-labelledby", "ar-sheet-t"); const x = btn("", "pop__x", () => AR.shut()); x.id = "ar-sheet-x"; x.setAttribute("aria-label", "Close"); x.append(ico("x")); const t = el("h2"); t.id = "ar-sheet-t"; t.tabIndex = -1; t.style.outline = "none"; const a = el("div"); a.id = "ar-sheet-a"; const b = el("div"); b.id = "ar-sheet-b"; D.append(h("div", "pop__in", x, a, t, b)); inner = voice(D); document.body.append(D); hold(D); D.addEventListener("close", () => { removeEventListener("wheel", lock, LOCK); goHome(); leave(); });
      D.addEventListener("click", e => { if (e.target !== D) return; const r = D.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) AR.shut(); }); }
    const k = kids.flat().filter(Boolean), top = k[0] && k[0].classList && k[0].classList.contains("kart") ? k.shift() : null; $("ar-sheet-a").replaceChildren(...(top ? [top] : [])); const T = $("ar-sheet-t"); T.replaceChildren(); AR.loud(T, title); $("ar-sheet-b").replaceChildren(...k);
    const was = D.open; if (!was){ came = spot(); if (D.showModal) D.showModal(); else D.setAttribute("open", ""); addEventListener("wheel", lock, LOCK); enter(); } if (!was || !D.contains(document.activeElement)) T.focus({preventScroll:true}); D.firstChild.scrollTop = 0; return D;
  };
  AR.shut = () => { if (D && D.open) D.close(); };
  AR.open = () => !!(D && D.open);
  /* Back closes a pop out and stays on the page. An open pop out lies on a step of its own in the browser's history, closing it any other way takes that step out again.
     Pages that write the address themselves never notice: a pushState takes over the extra step, a replaceState is done again on the page's own step, and the popstate and
     hashchange our step makes are kept from them (this file listens first). A page that is about to leave is left alone, history.back() would stop it. */
  const H = history, push = H.pushState.bind(H), swap = H.replaceState.bind(H), whole = u => u === undefined || u === null ? location.href : new URL(u, document.baseURI).href;
  let step = false, base = "", owed = null, away = 0, off = 0, leaving = 0, mute = 0;      /* step: ours is on top. base: the address under it. owed: what the page wrote meanwhile. leaving: our own way back is running */
  const roll = v => { try { H.scrollRestoration = v; } catch (_) {} };
  /* A page's own dialogs (the ticket on /slips, the order of the wheel, the menu of a message) lie on such a step too, and know nothing about it */
  const others = () => [...document.querySelectorAll("dialog[open]")].filter(n => n !== D), up = () => AR.open() || others().length > 0;
  const enter = () => { if (step || leaving || !up()) return; try { base = location.href; owed = null; roll("manual"); push(Object.assign({}, H.state, {pop:1}), ""); roll("auto"); step = true; } catch (_) { roll("auto"); } };
  const landed = () => { roll("auto"); if (!owed) return; const o = owed; owed = null; if (o[1].split("#")[1] !== location.href.split("#")[1]) mute = Date.now() + 400; try { swap(o[0], "", o[1]); } catch (_) {} };
  const leave = ms => { clearTimeout(off); off = setTimeout(() => { if (!step || leaving || up() || Date.now() - away < 9000) return; step = false; leaving = setTimeout(() => { leaving = 0; enter(); }, 1200); H.back(); }, ms || 280); };
  H.pushState = (s, t, u) => { if (!step) return push(s, t, u); swap(s, t, u); step = false; owed = null; if (up()) setTimeout(enter, 0); };
  H.replaceState = (s, t, u) => { if (!step) return swap(s, t, u); const to = whole(u); swap(Object.assign({}, s, {pop:1}), t, to); owed = [s, to]; };
  addEventListener("popstate", e => {
    const ours = !!(e.state && e.state.pop);
    if (leaving && !ours){ clearTimeout(leaving); leaving = 0; e.stopImmediatePropagation(); landed(); enter(); return; }
    if (ours){ e.stopImmediatePropagation(); clearTimeout(leaving); leaving = 0; if (!step){ step = true; base = location.href; if (!up()) leave(1); } return; }      /* forward again, onto a step whose pop out is gone */
    if (!step) return; step = false; const mine = location.href === base; if (mine){ e.stopImmediatePropagation(); landed(); } else { owed = null; roll("auto"); } if (AR.open()) AR.shut(); else { const n = others().pop(), x = n && n.querySelector('[aria-label="Close"]'); if (x) x.click(); else if (n && n.dispatchEvent(new Event("cancel", {cancelable:true}))) n.close(); } setTimeout(enter, 340);      /* only the one on top. What still lies under it gets its step back */
  });
  const seenOpen = l => { if (l.some(m => m.type === "childList" ? [...m.removedNodes].some(n => n.tagName === "DIALOG") : m.target.tagName === "DIALOG" && m.target !== D)) up() ? enter() : leave(); };
  new MutationObserver(seenOpen).observe(document.body, {subtree:true, attributes:true, attributeFilter:["open"]}); new MutationObserver(seenOpen).observe(document.body, {childList:true});
  addEventListener("hashchange", e => { if (Date.now() < mute){ mute = 0; e.stopImmediatePropagation(); } });
  addEventListener("beforeunload", () => { away = Date.now(); }); addEventListener("pageshow", e => { if (e.persisted){ away = 0; if (step && !up()) leave(); } });
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[href]"); if (a && !a.target && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && a.href.split("#")[0] !== location.href.split("#")[0]) away = Date.now(); });
  if (H.state && H.state.pop){ const s = Object.assign({}, H.state); delete s.pop; step = true; base = ""; owed = [Object.keys(s).length ? s : null, location.href]; leave(60); }      /* loaded again with a pop out open: that step is taken out first thing */
  /* one short sentence at the bottom. The same as EX.toast, only that it also shows over a pop out */
  let tz = 0; AR.toast = EX.toast = (text, bad) => { let t = $("ar-toast"); if (t) t.remove(); t = el("div", "toast" + (bad ? " is-bad" : ""), text); t.id = "ar-toast"; t.setAttribute("aria-hidden", "true"); over(t); AR.speak(text); t.getBoundingClientRect(); t.classList.add("is-on"); clearTimeout(tz); tz = setTimeout(() => { t.classList.remove("is-on"); setTimeout(() => t.remove(), 300); }, 3400); };

  /* ---------- people ---------- */
  /* What somebody wears (the closet): the look that came with the answer, else the one this page has seen already, else it is asked for once, for all faces of the page together. My own one lives on
     this phone: AR.look(). What the winner of a round put on a loser (AR.LOSER) shows on top of everything, also instead of a photo. A look can be {h, x, n, b, c}, see closet-items.js. p.crown: who leads a group wears a crown instead of the hat */
  AR.LOSER = /^(bag|dunce|clownwig|cone|bonnet|donkey|fish|tpcrown)$/; AR.looks = new Map(); const faces = new Map(); let asks = 0;
  AR.look = () => { const g = AR.store.get("guy_look") || {}, c = AR.store.get("closet") || {}, l = Object.assign({}, g.hat ? {h:g.hat} : null, c.look), f = c.forced; if (f && Date.parse(f.until) > AR.now()) l.h = f.k; return l; };
  AR.lookOf = p => p && (p.look || (p.me ? AR.look() : AR.looks.get(p.id))) || null;
  const wants = (p, mood, n) => { if (!window.EXILE || !window.EXILE.closet || !AR.arcade || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(p.id) || AR.looks.has(p.id) || !document.documentElement.classList.contains("signed-in")) return; faces.set(p.id, (faces.get(p.id) || []).concat([[p, mood, n]])); clearTimeout(asks);
    asks = setTimeout(async () => { const ids = [...faces.keys()].slice(0, 60), l = await AR.arcade("looks", {ids}).then(r => r.looks || {}, () => ({})); ids.forEach(id => { AR.looks.set(id, l[id] || null); if (l[id]) (faces.get(id) || []).forEach(([p, m, n]) => n.replaceChildren(...AR.guy(p, m).childNodes)); faces.delete(id); }); }, 150); };
  AR.guy = (p, mood) => { const n = el("span", "guy" + (p && p.me ? " is-me" : "")), w = AR.lookOf(p), l = p && p.crown && !(w && AR.LOSER.test(w.h)) ? Object.assign({}, w, {h:"crown"}) : w; if (window.STK && !(p && p.avatar && !(l && AR.LOSER.test(l.h)))) n.append(STK.guy(mood || (p && p.me && (AR.store.get("guy_look") || {}).mood) || "happy", (p && (p.id || p.name)) || "x", l && Object.keys(l).length ? l : undefined)); else n.append(EX.avatar(p || {})); if (p && p.id && !p.me && !p.look) wants(p, mood, n); n.setAttribute("aria-hidden", "true"); return n; };

  /* a button that sticks to the bottom: .is-stuck while it floats over something, so its dark ground is only there then */
  AR.stuck = n => { if (window.IntersectionObserver) requestAnimationFrame(() => { const low = parseFloat(getComputedStyle(n).bottom) || 0; new IntersectionObserver(([e]) => n.classList.toggle("is-stuck", e.intersectionRatio < 1), {threshold:[.5, 1], rootMargin:"0px 0px -" + (low + 1) + "px 0px"}).observe(n); }); else n.classList.add("is-stuck"); return n; };

  /* ---------- the same dice for everybody: a day's puzzle is thrown from words like "mystery nfl 2026-12-27" ---------- */
  AR.rng = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  AR.shuffle = (list, dice) => { const a = list.slice(), d = dice || Math.random; for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(d() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- a picture for the group chat ----------
     o: {title, big, sub, foot, sticker (an svg from STK or ART), tone:"blue"|"red"|"gold"|"green", rows:["🟩🟩⬛"] or cells:[["g","x"]]}. 1080 square. */
  AR.poster = async o => {
    const W = 1080, c = el("canvas"); c.width = c.height = W; const x = c.getContext("2d"); await Promise.all(["italic 900 100px Saira", "800 100px 'Saira Condensed'", "600 40px Sora"].map(f => document.fonts.load(f)));
    const tone = {blue:["#4C67F8", "#1A2BB0", "#080F3E"], red:["#F2402C", "#A3170B", "#2A0508"], gold:["#5B72F6", "#1A2BB0", "#080F3E"], green:["#2A8F86", "#123C8C", "#080F3E"]}[o.tone || "blue"], g = x.createRadialGradient(W / 2, -80, 60, W / 2, 200, 1250); g.addColorStop(0, tone[0]); g.addColorStop(.45, tone[1]); g.addColorStop(1, tone[2]); x.fillStyle = g; x.fillRect(0, 0, W, W);
    x.save(); x.globalAlpha = .1; x.fillStyle = "#fff"; [[-.5, .16], [-.12, .1], [.2, .12], [.55, .16]].forEach(([d, w]) => { x.beginPath(); x.moveTo(W / 2, -260); x.lineTo(W / 2 + d * 1900 - w * 900, W); x.lineTo(W / 2 + d * 1900 + w * 900, W); x.fill(); }); x.restore();
    x.fillStyle = "rgba(4,8,38,.5)"; x.fillRect(0, W - 132, W, 132);
    const fit = (t, face, max, width, min) => { let s = max; for (; s > (min || 40); s -= 4){ x.font = face.replace("$", s + "px"); if (x.measureText(t).width <= width) break; } return s; }, shade = (on, a) => { x.shadowColor = on ? "rgba(3,6,34," + (a || .55) + ")" : "transparent"; x.shadowBlur = on ? 34 : 0; x.shadowOffsetY = on ? 14 : 0; };
    let y = 96; x.textAlign = "center"; x.fillStyle = "#C9D5FF"; x.font = "600 38px Sora"; if (o.over) x.fillText(o.over, W / 2, y);
    if (o.sticker && window.STK && STK.image){ try { const im = await STK.image(o.sticker, 700), k = o.stickerH || (o.big && o.title ? 320 : 400), w = k * (im.width / im.height || 1); shade(true); x.drawImage(im, W / 2 - w / 2, y + 26, w, k); shade(false); y += 26 + k; } catch (_) {} }
    if (o.cells){ const n = o.cells[0].length, m = o.cells.length, s = Math.min(92, 760 / n, 420 / m), G = s * .16; y += 40; o.cells.forEach((r, i) => r.forEach((v, j) => { x.fillStyle = {g:"#45E7A2", y:"#FFD25E", r:"#F2402C", b:"#6C86FF", i:"#EAF0FF", x:"rgba(6,12,52,.6)"}[v] || v; const X = W / 2 - (n * s + (n - 1) * G) / 2 + j * (s + G), Y = y + i * (s + G); x.beginPath(); if (x.roundRect) x.roundRect(X, Y, s, s, s * .22); else x.rect(X, Y, s, s); x.fill(); })); y += m * (s + G); }
    if (o.big){ const s = fit(o.big, "800 $ 'Saira Condensed'", o.bigMax || (o.title ? 230 : 330), 940); y += s * .8 + 24; shade(true); x.fillStyle = "#fff"; x.fillText(o.big, W / 2, y); shade(false); y += 10; }
    x.font = "600 40px Sora"; const wide = t => x.measureText(t).width, W2 = String(o.sub || "").split(" "), sub = !o.sub ? [] : wide(o.sub) <= 940 || W2.length < 2 ? [o.sub] : W2.slice(1).map((_, i) => [W2.slice(0, i + 1).join(" "), W2.slice(i + 1).join(" ")]).sort((a, b) => Math.max(...a.map(wide)) - Math.max(...b.map(wide)))[0], low = sub.length && 38 + sub.length * 52;      /* too long for one line: two of about the same length */
    const words = String(o.title || "").toUpperCase().split(" "); let L = [], s = 168; for (; s > 60; s -= 6){ x.font = "italic 900 " + s + "px Saira"; L = [""]; words.forEach(w => { const n = L[L.length - 1] ? L[L.length - 1] + " " + w : w; if (x.measureText(n).width > 950 && L[L.length - 1]) L.push(w); else L[L.length - 1] = n; }); if (L.length * s * .92 < W - 190 - y - low && L.every(t => x.measureText(t).width <= 960)) break; }
    y += Math.max(0, (W - 190 - (low && low - 10) - y - L.length * s * .92) / 2); shade(true); x.fillStyle = "#fff"; L.forEach(t => { y += s * .92; x.fillText(t, W / 2, y - s * .12); }); shade(false);
    x.fillStyle = "#DCE4FF"; const big = sub.length ? Math.min(...sub.map(t => fit(t, "600 $ Sora", 42, 940, 24))) : 0; if (big) x.font = "600 " + big + "px Sora"; sub.forEach((t, i) => x.fillText(t, W / 2, y + 62 + i * 52));
    x.textAlign = "left"; x.fillStyle = "#C9D5FF"; x.font = "600 36px Sora"; const ft = o.foot || "joinexile.com"; x.fillText(ft.length > 36 ? ft.slice(0, 35) + "…" : ft, 60, W - 54); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 62px Saira"; x.fillText("EXILE.", W - 58, W - 46);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], "exile.png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));
  };
  /* The share button. The picture is drawn ahead of time, so the phone's share sheet opens on the tap itself.
     o.poster: what goes on the kit's poster. Or o.pic: the page's own picture, a function that gives a canvas, a Blob or a File (or a promise of one).
     The picture has changed since? button.redraw() asks for it again. */
  const asFile = async x => { if (x && x.toBlob) x = await new Promise(ok => x.toBlob(ok, "image/png")); return !x || x instanceof File ? x : new File([x], "exile." + (/jpe?g/.test(x.type) ? "jpg" : "png"), {type:x.type || "image/png"}); };
  AR.shareBtn = (label, cls, o) => { let file = null, turn = 0, busy = null; const redraw = () => { const t = ++turn; file = null; busy = (async () => o.pic ? asFile(await o.pic()) : o.poster ? AR.poster(o.poster) : null)().then(f => { if (t === turn) file = f; }).catch(() => {}); }; redraw(); return Object.assign(btnIco("send", label, cls || "btn is-go", async () => { const url = o.url || location.origin + location.pathname, text = String((typeof o.text === "function" ? o.text() : o.text) || "").replace(/\b(Jr|Sr|St)\.\.(?!\.)/g, "$1."); if (o.done) o.done(); if (o.pic && !file) await Promise.race([busy, new Promise(ok => setTimeout(ok, 1500))]); try { if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text:text + "\n" + url}); if (o.sent) o.sent("shared"); return; } } catch (e) { if (e && e.name === "AbortError") return; } EX.share({text, url}).then(how => { if (o.sent) o.sent(how); }); }), {redraw}); };
  /* No share sheet and no clipboard (a browser inside another app): the old way of copying, and if that is off too, the words themselves to hold a finger on */
  EX.share = async data => {
    try { if (navigator.share){ await navigator.share(data); return "shared"; } } catch (e) { if (e && e.name === "AbortError") return "no"; }
    const t = [data.text, data.url].filter(Boolean).join("\n"); try { await navigator.clipboard.writeText(t); AR.toast("Copied. Paste it in the chat."); return "copied"; } catch (_) {}
    const x = el("textarea", "copyit"); x.value = t; x.readOnly = true; x.setAttribute("aria-label", "The words and the link"); const at = AR.open() ? D : document.body, had = document.activeElement; at.append(x); x.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (_) {} x.remove(); if (had && had.focus) had.focus({preventScroll:true}); if (ok){ AR.toast("Copied. Paste it in the chat."); return "copied"; }
    const was = back_(); x.classList.add("is-on"); x.rows = Math.min(6, Math.ceil(t.length / 34) + (data.url && data.text ? 1 : 0)); x.addEventListener("focus", () => x.select()); AR.sheet("Copy it by hand", el("p", "sub", "Hold your finger on it, tap Copy, paste it in the chat."), x, btn(was ? "Back" : "Done", "btn btn--wide is-go", () => was ? was() : AR.shut())); x.setSelectionRange(0, t.length); return "no";
  };
  /* The link that brings somebody into a knockout group. Short, and in the chat it shows the group's own name and who is in (api/in.js). No code: the page itself */
  AR.invite = (code, nba) => { const b = code && (AR.store.get("ko_sign") || {})[code], q = [nba && "league=nba", b && "b=" + b].filter(Boolean).join("&"); return location.origin + (code ? "/in/" + code : "/knockout") + (q ? "?" + q : ""); };      /* b: my sign in this group, it says who brought whoever comes with it (group.my_link) */
  const btnIco = AR.btnIco = (k, label, cls, fn) => { const b = btn("", cls, fn); b.append(ico(k), label); return b; };

  /* ---------- sign in by text code ---------- */
  const field = AR.field = (label, attrs, cls) => { const i = el("input", cls); Object.keys(attrs).forEach(k => i.setAttribute(k, attrs[k])); return {f:h("label", "field", label, i), i}; };
  const status = AR.status = () => { const s = el("p", "form__status"); s.setAttribute("role", "status"); s.say = (t, bad) => { s.textContent = t || ""; s.classList.toggle("is-error", !!bad); if (t && bad) seen(s); }; return s; };
  /* A mistake is no use below the edge of a small phone, or behind its keyboard: the words and the button under them come into sight, after the browser has moved to the field */
  const seen = s => requestAnimationFrame(() => setTimeout(() => { const box = s.closest(".pop__in"); if (!box) return; const v = window.visualViewport, end = Math.min(box.getBoundingClientRect().bottom, v ? v.offsetTop + v.height : innerHeight) - 14, b = s.nextElementSibling, low = (b && b.matches(".btn") ? b : s).getBoundingClientRect().bottom + 6, by = low - end, top = s.getBoundingClientRect().top - box.getBoundingClientRect().top - 60; if (by > 0) box.scrollBy({top:Math.min(by, Math.max(0, top)), behavior:CALM.matches ? "auto" : "smooth"}); }, 40));
  /* What the pop out shows now, to put it back later just as it was, with what was typed */
  const back_ = () => { if (!AR.open()) return null; const t = $("ar-sheet-t").textContent, a = [...$("ar-sheet-a").childNodes], b = [...$("ar-sheet-b").childNodes]; return () => { AR.sheet(t, ...a, ...b); }; };
  AR.usPhone = v => { let d = String(v || "").replace(/\D/g, ""); if (d.length === 11 && d[0] === "1") d = d.slice(1); return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? "+1" + d : null; };
  const showPhone = p => "(" + p.slice(2, 5) + ") " + p.slice(5, 8) + " " + p.slice(8);
  AR.otpError = msg => {
    const m = String(msg || "").toLowerCase();
    if (m.includes("expired") || (m.includes("invalid") && (m.includes("token") || m.includes("otp") || m.includes("code")))) return "That code is wrong or has expired. Check it, or send a new one.";
    if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "Too many tries. Wait a minute and try again.";
    if (m.includes("signups not allowed")) return "No account uses that number yet. Go back and tap Sign up.";
    if (m.includes("provider") || m.includes("disabled") || m.includes("error sending") || m.includes("sms")) return "We could not text that number right now. Try again in a bit, or write to hello@joinexile.com.";
    if (m.includes("phone")) return "That number was not accepted. Use a 10 digit US mobile number.";
    return "That did not work. Try again, or write to hello@joinexile.com.";
  };
  /* The number, and for a new player the 18 and over box. Used inside a form: kids to show, send() to text the code and go on. */
  AR.phoneBits = (fresh, back, keep) => { if (!EX.sb && EX.cfg) lib().catch(() => {});      /* somebody is about to type a number: the login comes while they do */
    const num = field("Mobile number", {type:"tel", inputmode:"tel", autocomplete:"tel-national", placeholder:"555 555 0123", maxlength:"20", id:"k-phone"}), kids = [num.f], tick = el("input"); tick.type = "checkbox"; tick.id = "k-adult"; num.i.value = AR.store.get("phone") || "";
    if (fresh){ const t = el("span"), a = (x, u) => { const n = el("a", null, x); n.href = u; n.target = "_blank"; return n; }; t.append("I am 18 or older, and I agree to the ", a("terms", "/terms"), " and the ", a("privacy page", "/privacy"), "."); kids.push(h("label", "check", tick, t)); }
    const mail = el("a", null, fresh || keep ? "Use email instead" : "Log in with email instead"); mail.href = "/account?" + (fresh || keep ? "new=1" : "in=1") + "&next=" + encodeURIComponent(back || location.pathname + location.search);
    const fine = h("p", "form__fine", "Only used to log you in. No promo texts. Carrier message rates may apply. Number from abroad? ", mail, ".");
    return {kids, fine, async send(st, go, done){
      const phone = AR.usPhone(num.i.value);
      if (!phone){ const v = num.i.value.trim(), far = /^(\+|00)(?!1)/.test(v) || v.replace(/\D/g, "").length > 11, to = mail.cloneNode(true); st.say(far ? "Texts only go to US numbers for now. " : v ? "That is not a US mobile number. It has 10 digits. From abroad? " : "Type your US mobile number, 10 digits. From abroad? ", true); st.append(to, "."); num.i.focus(); return; }
      if (fresh && !tick.checked){ st.say("Tick the box to confirm you are 18 or older and agree to the terms.", true); tick.focus(); return; }
      AR.store.set("phone", num.i.value.trim()); mailTo = mail.href; const out = codeOut(), was = back_();
      if (out && out.phone === phone && Date.now() - out.at < 60e3 && !out.way === !keep) return codeStep(phone, fresh, done, was, out.at, out.way);      /* one is on its way already. A second one so soon would only be refused */
      const how = await text(phone, fresh, st, go, keep && "keep"); if (how) codeStep(phone, fresh, done, was, 0, how === true ? "" : how);
    }};
  };
  /* A code is out: for ten minutes this phone knows it, so a tab that was thrown away while somebody read their texts opens on the code again */
  const codeOut = () => { const c = AR.store.get("code"); return c && /^\+1\d{10}$/.test(c.phone) && Date.now() - c.at >= 0 && Date.now() - c.at < 10 * MIN ? c : null; }, codeDone = () => AR.store.set("code", null);
  /* The login is the biggest file of all, and somebody who has never been here does not need it to see a page. index.html, knockout.html and how.html leave it out for them:
     it comes once everything else is there, or when somebody wants to log in. Whatever talks to EX.sb after a tap waits for AR.lib() first */
  let libP = null; const lib = AR.lib = () => libP || (libP = new Promise((ok, no) => { if (EX.sb) return ok(); const s = el("script"); s.src = "/vendor/supabase-2.119.2.js"; s.onload = () => { const c = window.EXILE.supabase; EX.sb = EX.sb || window.supabase.createClient(c.url, c.key); ok(); }; s.onerror = () => { libP = null; s.remove(); no(new Error("No internet right now. Try again in a moment.")); }; document.head.append(s); }));
  if (!EX.sb && EX.cfg && (/has-acct/.test(document.documentElement.className) || /access_token|[?&]code=/.test(location.hash + location.search))) addEventListener("load", () => setTimeout(() => AR.nolib || lib().catch(() => {}), 1200));      /* somebody new never loads it by looking around: the sheet with the number brings it (phoneBits), the front page asks for it at the first pick. AR.nolib: a page that wants to ask for it by itself */
  /* A seat without a phone number (seat.js): it comes the first time somebody is about to need a login, or when this phone sits here with only a name */
  let seatP = null; AR.seat = () => window.SEAT ? Promise.resolve(window.SEAT) : seatP || (seatP = new Promise((ok, no) => { const s = el("script"); s.src = "/seat.js"; s.onload = () => ok(window.SEAT); s.onerror = () => { seatP = null; s.remove(); no(new Error("no seat")); }; document.head.append(s); }));
  AR.guest = () => { try { return !!JSON.parse(localStorage.getItem("sb-" + new URL(EX.cfg.url).hostname.split(".")[0] + "-auth-token")).user.is_anonymous; } catch (_) { return false; } };
  /* way: "keep", the number goes on the seat of whoever sits here. "had", it turned out to have an account already: a code to log in there, and the seat moves over. Otherwise a plain login */
  async function text(phone, fresh, st, go, way){
    try { go.disabled = true; st.say("Texting you a code."); const r = await patient(() => lib().then(() => way === "keep" ? EX.sb.auth.updateUser({phone}) : EX.sb.auth.signInWithOtp({phone, options:{shouldCreateUser:!!fresh}})), {once:true, ms:20e3}); if (r.error && way === "keep" && (r.error.code === "phone_exists" || /already.*registered/i.test(r.error.message))) return await text(phone, false, st, go, "had"); if (r.error){ st.say(AR.otpError(r.error.message), true); return false; } st.say(""); AR.store.set("code", {phone, fresh:!!fresh, at:Date.now(), path:location.pathname, way:way || undefined}); return way || true; }
    catch (_) { st.say("No connection. Check your internet and try again.", true); return false; } finally { go.disabled = false; }
  }
  let mailTo = "";      /* a code that never comes: after the minute there is a second way in, by email */
  function codeStep(phone, fresh, done, was, at, way){
    const slow = el("a", "linkbtn", "No text? Use email"); slow.href = mailTo || "/account?in=1&next=" + encodeURIComponent(location.pathname + location.search); slow.hidden = true;
    const form = el("form"), st = status(), otp = field("6 digit code", {type:"text", inputmode:"numeric", autocomplete:"one-time-code", pattern:"[0-9]*", maxlength:"6", placeholder:"000000", id:"k-otp"}, "otp"), go = btn("Continue", "btn btn--wide btn--loud is-go"), again = btn("Send a new code", "linkbtn"); go.type = "submit"; form.noValidate = true;
    let wait = Math.max(0, Math.min(60, 60 - Math.round((Date.now() - (at || Date.now())) / 1000))); const cool = () => { again.disabled = wait > 0; slow.hidden = wait > 0; again.textContent = wait > 0 ? "Send a new code in " + wait + "s" : "Send a new code"; if (wait-- > 0 && again.isConnected) setTimeout(cool, 1000); };
    again.addEventListener("click", async () => { if (await text(phone, fresh, st, go, way)){ wait = 60; cool(); st.say("Sent again."); } });
    otp.i.addEventListener("input", () => { const v = otp.i.value.replace(/\D/g, "").slice(0, 6); if (v !== otp.i.value) otp.i.value = v; if (v.length === 6 && !go.disabled) form.requestSubmit ? form.requestSubmit() : go.click(); });
    form.addEventListener("submit", async e => {
      e.preventDefault(); if (go.disabled) return; const token = otp.i.value.replace(/\D/g, "");
      if (token.length !== 6){ st.say("Enter the 6 digit code from the text.", true); otp.i.focus(); return; }
      let inn = false;
      try {
        go.disabled = AR.busy = true; st.say("Checking the code."); const r = await patient(() => lib().then(async () => {
          const S = way !== "keep" && AR.guest() ? await AR.seat().then(async s => await s.mark(EX.sb) && s).catch(() => null) : null, r = await EX.sb.auth.verifyOtp({phone, token, type:way === "keep" ? "phone_change" : "sms"});      /* sits here with only a name, and logs in to an account: the picks and the group come along */
          if (!r.error && way === "keep") await EX.sb.auth.refreshSession().catch(() => null); if (!r.error && S) await S.adopt(EX.sb).catch(() => {}); return r; }), {once:true, ms:25e3});
        if (r.error || !r.data || !r.data.session){ st.say(AR.otpError(r.error ? r.error.message : ""), true); otp.i.select(); return; }
        inn = true; codeDone(); if (!AR.guest()) AR.store.set("seat", null); if (window.EXILE.setSignedIn) window.EXILE.setSignedIn(true); AR.face(); await done(t => st.say(t)); setTimeout(hi, 700);
      } catch (x) { if (inn && done.failed) await done.failed(x); else st.say(x.message, true); }      /* they are logged in by now, so the next try skips the code */
      finally { go.disabled = AR.busy = false; }
    });
    const other = btn("Wrong number?", "linkbtn", () => { codeDone(); if (was) was(); else AR.login({fresh, phone:true, done:() => location.reload()}); const i = $("k-phone"); if (i){ i.focus(); i.select(); } });
    form.append(...(way === "had" ? [el("p", "sub", "That number has an account already. Type the code, and your seat moves in there.")] : []), otp.f, st, go, h("p", "form__fine code__f", "Sent to " + showPhone(phone) + ". ", other, again, slow)); const box = AR.sheet("Check your texts", form); cool(); otp.i.focus(); box.addEventListener("close", () => { const c = codeOut(); if (c && form.isConnected && !AR.busy) AR.store.set("code", Object.assign(c, {shut:true})); }, {once:true});      /* closed on purpose: then it stays closed */
  }
  /* The page was loaded again with a code out. The page's own next step is gone, so after the code it loads once more and everything it kept is there */
  addEventListener("load", () => setTimeout(async () => { const c = codeOut(); if (!c || c.shut || c.path !== location.pathname || AR.open()) return; const u = await EX.me().catch(() => null); if (u && !u.is_anonymous) return codeDone(); if (!AR.open()) codeStep(c.phone, c.fresh, async () => { if (c.way === "keep") AR.store.set("seat_hi", {t:"Seat saved. Your number opens it on any phone.", at:Date.now()}); AR.shut(); location.reload(); }, null, c.at, c.way); }, 500));
  /* what came along with a login (seat.js) is said on the page that is there after it. A seat that could not move yet is tried again */
  const hi = () => { const m = AR.store.get("seat_hi"); if (!m) return; AR.store.set("seat_hi", null); if (Date.now() - m.at < MIN) AR.toast(m.t); };
  addEventListener("load", () => setTimeout(() => { hi(); if (AR.store.get("seat_from") && !AR.guest() && document.documentElement.classList.contains("signed-in")) Promise.all([AR.seat(), lib()]).then(([s]) => s.adopt(EX.sb)).then(hi).catch(() => {}); }, 1100));
  /* o: {fresh: a new player may sign up, title, text, done(): after it worked}. Asks for a name only when o.name is set: o.name(name) saves it. */
  /* config.js, guest: whoever is new says a name and is in (seat.js). phone:true asks for a number all the same. Somebody who sits here with only a name and wants more puts their number on it */
  AR.login = o => { o = o || {}; const mine = AR.guest(); if (o.fresh && (mine || (!o.phone && (window.EXILE || {}).guest === true))) return AR.seat().then(s => s.login(o)).catch(() => false).then(yes => { if (!yes) byCode(o); }); byCode(o); return Promise.resolve(); };
  const byCode = o => {
    const form = el("form"), st = status(), ph = AR.phoneBits(!!o.fresh), go = btn("Text me a code", "btn btn--wide btn--loud is-go"), name = o.fresh && o.name ? field("Your name, as friends will see it", {type:"text", maxlength:"40", autocomplete:"name", placeholder:"First name works", id:"k-name"}) : null; go.type = "submit"; form.noValidate = true; if (name) name.i.value = AR.store.get("ko_name") || "";
    form.append(...[o.text ? el("p", "sub", o.text) : null, name && name.f, ...ph.kids, st, go, ph.fine].filter(Boolean));
    form.addEventListener("submit", e => { e.preventDefault(); const who = name ? name.i.value.trim() : ""; if (name && who.length < 2){ st.say("Add your name so friends know who you are.", true); name.i.focus(); return; } if (name) AR.store.set("ko_name", who); ph.send(st, go, async say => { if (name) await o.name(who, say); AR.shut(); if (o.done) await o.done(); else location.reload(); }); });
    if (!o.fresh && !AR.guest()) form.append(h("p", "form__fine", "New here? ", btn("Sign up", "linkbtn", () => AR.login(Object.assign({}, o, {fresh:true, title:"Sign up"}))))); AR.sheet(o.title || (o.fresh ? "Sign up" : "Log in"), form);
  };
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-login]"); if (b){ e.preventDefault(); AR.login({done:() => location.reload()}); } });

  /* the film of an exile (exile-clip.js) and what makes a video of it (clip.js), loaded the first time somebody needs them. They do not come: the page stays as it is */
  let filmP = null; AR.film = fn => (filmP || (filmP = ["/clip.js", "/exile-clip.js"].reduce((p, n) => p.then(() => new Promise((ok, no) => { const s = el("script"); s.src = n; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("no " + n)); }; document.head.append(s); })), Promise.resolve()))).then(() => fn(window.XC)).catch(() => { if (!window.XC) filmP = null; });
  /* ---------- the games. k is also the key of its sticker (STK.game) and of its page's files. daily: a new one every day at 4 am in New York ---------- */
  AR.GAMES = [
    {k:"knockout", name:"Knockout", path:"/knockout", text:"Pick 3. Worst scores get exiled.", kind:"friends"}, {k:"tonight", name:"Tonight", path:"/tonight", text:"One link. Last one does the dishes.", kind:"friends"}, {k:"big", name:"The Big One", path:"/big", get text(){ return (window.EXILE || {}).big !== true && AR.day() < "2027-01-16" ? "Everybody on one floor. Starts January 16." : "Everybody on one floor. One is left."; }, kind:"friends"}, {k:"seven", name:"The daily seven", path:"/seven", text:"Seven quick games a day. Last place gets exiled.", kind:"friends"}, {k:"trapdoor", name:"Trapdoor", path:"/trapdoor", text:"Wrong answer, long way down.", kind:"friends"}, {k:"flame", name:"The flame", path:"/flame", text:"You and one friend keep a fire alive.", kind:"friends"}, {k:"rivals", name:"Chat vs chat", path:"/rivals", text:"Your chat against theirs. Best average wins.", kind:"friends"}, {k:"wars", name:"House wars", path:"/wars", text:"Up to 16 chats. The worst one falls.", kind:"friends"}, {k:"awards", name:"Awards night", path:"/awards", text:"Your league votes. Somebody gets the toilet.", kind:"friends"}, {k:"vote", name:"The vote", path:"/vote", text:"Who gets exiled? The chat decides.", kind:"friends"}, {k:"sit", name:"Start or sit", path:"/sit", text:"Two guys, one spot. Penny makes the call.", kind:"friends"}, {k:"perfect", name:"Perfect season", path:"/perfect", get text(){ return AR.chose() === "nfl" ? "Six spins. Can you go 17 and 0?" : "Five spins. Can you go 82 and 0?"; }, kind:"friends"}, {k:"duel", name:"1 on 1", path:"/duel", text:"Five calls. Your buddy gets the other side.", kind:"friends"}, {k:"bookie", name:"You're the bookie", path:"/bookie", text:"Lines on your friends. Loser does the dishes.", kind:"friends"}, {k:"draft", name:"Draft night", path:"/draft", text:"Draft a team in five minutes. Win tonight.", kind:"friends"}, {k:"picksix", name:"Pick six", path:"/picksix", text:"Six guys, six clubs. He loses, he's exiled.", kind:"friends"}, {k:"bracket", name:"Playoff bracket", path:"/bracket", text:"13 picks. One link for the whole chat.", kind:"friends"},
    {k:"parlay", name:"Group parlay", path:"/parlay", text:"One leg each. Who sells?", kind:"friends"}, {k:"blind", name:"Blind rank", path:"/blind", text:"Lock him in before you know who's next.", kind:"friends"}, {k:"party", name:"The couch party", path:"/party", text:"Who falls asleep first? Twelve calls, one room.", kind:"friends"}, {k:"imposter", name:"The imposter", path:"/imposter", text:"Everybody knows the player. One is lying.", kind:"friends"},
    {k:"slips", name:"Slips", path:"/slips", text:"Free coins. Real lines. Up to 40x.", kind:"picks"}, {k:"streak", name:"Streak", path:"/streak", text:"One pick at a time. How many in a row?", kind:"picks"}, {k:"pickem", name:"Beat the books", path:"/pickem", text:"Pick every winner. Beat the favorites.", kind:"picks"},
    {k:"higher", name:"Higher", path:"/higher", text:"Who has more? One miss, you're out.", kind:"daily"}, {k:"wrongguy", name:"Wrong Guy", path:"/wrongguy", text:"Two stat lines. Which one is him?", kind:"daily"}, {k:"mystery", name:"Mystery player", path:"/mystery", text:"8 tries to name him.", kind:"daily"}, {k:"grid", name:"Grid", path:"/grid", text:"Nine boxes. Nine players.", kind:"daily"},
    {k:"five", name:"15 coin five", path:"/five", text:"15 coins. Build the best five.", kind:"daily"}, {k:"huddle", name:"Huddle", path:"/huddle", text:"16 players. Find the four groups.", kind:"daily"}, {k:"path", name:"Career path", path:"/path", text:"His teams, in order. Who is it?", kind:"daily"}, {k:"cards", name:"Packs", path:"/cards", text:"A free pack every day. Rip one against a friend.", kind:"daily"},
    {k:"scramble", name:"Scramble", path:"/scramble", get text(){ const k = AR.store.get("scramble"), b = AR.store.get("scramble_day"); return k && k.runs && !(b && b.over && b.d === AR.day()) ? "Today's run is open. One try." : "Tiny games. Five seconds each. Faster."; }, kind:"play"}, {k:"kick", name:"The kick", path:"/kick", text:"Flick it through. Mind the wind.", kind:"play"}, {k:"threes", name:"Three point contest", path:"/threes", text:"25 balls. 60 seconds. Get hot.", kind:"play"}, {k:"drill", name:"Two minute drill", path:"/drill", text:"Down 4. 75 yards. One thumb.", kind:"play"}, {k:"rewind", name:"Rewind", path:"/rewind", text:"Play an old week again. Do you survive?", kind:"play"},
    {k:"playoffs", name:"Playoff machine", path:"/playoffs", get text(){ return AR.league() === "nba" ? "Who is in right now? The whole bracket." : "Pick every game. See who gets in."; }, kind:"picks"}, {k:"lines", name:"Set the line", path:"/lines", text:"Guess the number before the books show it.", kind:"picks"},
    {k:"sweat", name:"The sweat", path:"/sweat", text:"Everything you have riding, live.", kind:"live"},
    {k:"watch", name:"Watch the cartoon", path:"/watch", text:"Missed the game? Every play, acted out.", kind:"live"},
    {k:"couch", name:"Last one on the couch", path:"/couch", text:"Every quarter the worst one gets kicked off.", kind:"live"},
    {k:"reel", name:"The reel", path:"/reel", get text(){ return AR.league() === "nba" ? "The last baskets as cartoons." : "Every touchdown as a cartoon."; }, kind:"live"},
    {k:"call", name:"Call it", path:"/call", get text(){ return AR.league() === "nba" ? "Who wins the next 3 minutes?" : "Touchdown or punt? Bring the chat."; }, kind:"live"}, {k:"bingo", name:"Couch bingo", path:"/bingo", text:"Five in a row wins the couch.", kind:"live"}, {k:"squares", name:"Squares", path:"/squares", text:"100 boxes. Whose box is the score?", kind:"live"}, {k:"superbowl", name:"The big game", path:"/superbowl", text:"The countdown, the winner, the whole party.", kind:"live"},
    {k:"map", name:"The map", path:"/map", text:"Every game of the day, seen from space.", kind:"live"},
    {k:"tv", name:"TV mode", path:"/tv", text:"The big screen runs itself.", kind:"live"},
    {k:"versus", name:"Who you got?", path:"/versus", text:"Two players. One tap. Who is wrong?", kind:"chat"}, {k:"walkout", name:"The walk out", path:"/walkout", text:"Your chat comes out of the tunnel. With fire.", kind:"chat"}, {k:"dance", name:"Make him dance", path:"/dance", text:"Any player does the worm. Send the video.", kind:"chat"}, {k:"fans", name:"Which fan are you?", path:"/fans", text:"62 teams. 62 ways to dress up.", kind:"chat"}, {k:"robbed", name:"Robbed", path:"/robbed", text:"Five bad beats a day. You judge.", kind:"chat"}, {k:"proof", name:"Prove it", path:"/proof", text:"The loser's photo, as breaking news.", kind:"chat"}, {k:"roast", name:"Talk trash", path:"/roast", text:"Your friend on 16 posters. Send one.", kind:"chat"}, {k:"exile", name:"Exile a friend", path:"/exile", text:"Your friend flies. Ten seconds, with sound.", kind:"chat"}, {k:"closet", name:"The closet", path:"/closet", text:"Dress your guy. Win, and dress the loser.", kind:"chat"}, {k:"punishments", name:"Punishments", path:"/punishments", text:"100 ideas for last place. Let the chat vote.", kind:"chat"}, {k:"wrapped", name:"Your team, wrapped", path:"/wrapped", text:"The season in ten cards. Some of them hurt.", kind:"chat"}, {k:"capsule", name:"Time capsule", path:"/capsule", text:"Say it now. Dig it up in a year.", kind:"chat"}, {k:"calledit", name:"Called it", path:"/calledit", text:"Say it now. Sealed with a date.", kind:"chat"}, {k:"iq", name:"Ball IQ", path:"/iq", text:"Do you know ball? Prove it.", kind:"chat"}, {k:"tiers", name:"Tier list", path:"/tiers", text:"Rank them all. Start a fight.", kind:"chat"}, {k:"wheel", name:"The wheel", path:"/wheel", text:"The loser spins. No mercy.", kind:"chat"}, {k:"rookie", name:"Rookie card", path:"/rookie", text:"Your name on a jersey. Your own card.", kind:"chat"}, {k:"trade", name:"Who says no?", path:"/trade", text:"A trade. Tap the team that hangs up.", kind:"chat"}, {k:"island", name:"The island", path:"/island", text:"Life after you got exiled.", kind:"chat"}, {k:"group", name:"Your group", path:"/group", text:"The table, the faces, the talk.", kind:"chat"},
    {k:"rundown", name:"The rundown", path:"/rundown", text:"Last night in 60 seconds.", kind:"read"}, {k:"recap", name:"The recap", path:"/recap", text:"Your group's week as a late night show.", kind:"read"}, {k:"paper", name:"The Daily Exile", path:"/paper", text:"A loud front page every morning.", kind:"read"},
  ];
  AR.sticker = (k, only) => { try { const n = STK.game(k, only); if (n) return n; } catch (_) {} return STK.game("mystery"); };
  /* The top of a game page: its sticker, a loud title, one line, and small tags above. Fill with AR.fill(node, AR.hero({...})) */
  AR.hero = o => h("header", "hero", o.tags && o.tags.length ? h("div", "tags hero__tags", ...o.tags) : null, h("div", "hero__in", h("div", "hero__t", AR.loud(el("h1"), o.title), o.sub ? el("p", "sub", o.sub) : null), h("span", "hero__s", o.art || AR.sticker(o.game))), o.foot || null);
  AR.tag = (kids, cls) => h("span", "tag2" + (cls ? " tag2--" + cls : ""), ...[].concat(kids));
  /* NFL | NBA. Remembers the last choice on this device: AR.league() */
  let tapped = ""; const LG = k => k === "nba" || k === "nfl" ? k : null, FOR = (/[#&]b=(nfl|nba)/.exec(location.hash) || [])[1], SENT = () => /^\/knockout/.test(location.pathname) && EX.q.get("code") ? FOR || (AR.off("nfl") ? null : "nfl") : null;      /* an invite names only the NBA (AR.invite). One without a league is football's, whatever this phone looked at last. Three picks from a friend carry their board behind the # */
  AR.chose = () => tapped || LG(EX.q.get("league")) || SENT() || LG(AR.store.get("league")); AR.league = set => { if (LG(set)){ tapped = set; AR.store.set("league", set); } return AR.chose() || (AR.off("nfl") && !AR.off("nba") ? "nba" : "nfl"); };
  /* Somebody new who comes in from outside through an NBA door (/?league=nba) came for the NBA: the next page has to know it too. A league somebody chose stays (/knockout does this by itself) */
  if (EX.q.get("league") === "nba" && !LG(AR.store.get("league")) && /^\/(games|scores)?$/.test(location.pathname) && !document.referrer.startsWith(location.origin + "/")) AR.store.set("league", "nba");
  /* The sport of the pictures: the league somebody chose. Nobody chose: what is on right now (on: {nfl, nba}, said by whoever has read the scores), else football */
  AR.sport = on => { if (on) AR.store.set("on_air", {nfl:!!on.nfl, nba:!!on.nba, at:AR.now()}); const a = AR.chose() ? null : AR.store.get("on_air"); return a && a.nba && !a.nfl && Math.abs(AR.now() - a.at) < 72e5 ? "nba" : AR.league(); };
  AR.leagues = (cur, fn, more) => { const n = h("div", "seg"); n.setAttribute("role", "group"); n.setAttribute("aria-label", "League"); [["nfl", "NFL"], ["nba", "NBA"]].concat(more || []).forEach(([k, t]) => { const b = btn("", "", () => { if (b.getAttribute("aria-pressed") === "true") return; n.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); if (k === "nfl" || k === "nba") AR.league(k); AR.buzz(8); fn(k); }); if (k === "nfl" || k === "nba") b.append(STK.ball(k)); b.append(t); b.setAttribute("aria-pressed", String(k === cur)); n.append(b); }); return n; };
  /* How it works, in a pop out: steps [[a node or an icon name, "words"], ...] */
  AR.how = (title, steps, foot) => AR.sheet(title, h("ol", "how", ...steps.map(([a, t], i) => h("li", null, h("span", "how__a", typeof a === "string" ? ico(a) : a), h("span", null, el("b", null, String(i + 1)), AR.loud(el("span"), t))))), foot ? el("p", "sub", foot) : null, btn("Got it", "btn btn--wide is-go", () => AR.shut()));
  /* A dare that came with the link: /higher?beat=14&from=Maya */
  const TOP = {mystery:100, wrongguy:5, robbed:5, path:100, huddle:100, grid:900, higher:100, threes:34, kick:99, iq:200, streak:200, scramble:200};      /* the best anybody can do there, from each game's own file. A link that says more is a joke, and no dare */
  /* AR.dare({k:"mystery", lg:"nba", n:70}) is the button under a result that puts it into the group chat (dare.js, which comes along then). null when nobody is signed in, and it takes itself away when there is no group */
  const intoChat = o => { if (!document.documentElement.classList.contains("signed-in") || !AR.arcadeUp || !AR.arcadeUp() || (o.poke && !(o.g && o.g.id))) return null; const at = h("div", "dare"), go = () => window.DARE ? o.poke ? DARE.poke(o) : DARE.bar(at, o) : at.remove(); if (window.DARE) go(); else { const s = el("script"); s.src = "/dare.js"; s.onload = go; s.onerror = () => { at.remove(); if (o.poke && o.text) o.text(); }; document.head.append(s); } return at; };
  AR.dare = o => { if (o) return intoChat(o); const s = EX.q.get("beat"), n = (EX.q.get("from") || "").replace(/[^\p{L}\p{N} .']/gu, "").trim().slice(0, 20); return s && /^\d{1,4}$/.test(s) && Number(s) <= (TOP[location.pathname.slice(1)] || 999) ? {score:Number(s), name:n || "A\u00a0friend"} : null; };      /* one word: kick and drill only take the first one */
  AR.dareUrl = (score, more) => { const u = new URL(location.origin + location.pathname); if (more) Object.entries(more).forEach(([k, v]) => u.searchParams.set(k, v)); u.searchParams.set("beat", score); const n = AR.store.get("ko_name"); if (n) u.searchParams.set("from", AR.first(n)); return u.href; };
  /* The end of a game for somebody who came alone, from a video: one loud thing (funnel.js) instead of the page's own buttons (old, a list of nodes). With a login, a group or a third day here nobody sees it, and nothing is loaded.
     AR.fun.sent(o): the page has sent its own link, and now? .bar(o, b): the words over a page's own button b that sends. .came: the part behind the #, before a page tidies up its address */
  const lone = () => { const c = document.documentElement.classList, a = AR.store.get("app") || {}, p = AR.store.get("pocket") || {}; return !!EX.cfg && !c.contains("signed-in") && !c.contains("has-acct") && !AR.store.get("ko_group") && !(a.days > 2) && Object.keys(p.days || {}).filter(d => d !== AR.day()).length < 2; }, funnel = fn => { if (window.FUN) return fn(); const s = el("script"); s.src = "/funnel.js"; s.onload = fn; s.onerror = () => s.remove(); document.head.append(s); };
  AR.fun = (o, old) => { if (!lone()) return old; const at = h("div", "fun", ...old); funnel(() => FUN.end(at, o, old)); return at; }; AR.fun.came = location.hash; AR.fun.sent = o => { if (lone()) funnel(() => FUN.sent(o)); }; AR.fun.bar = (o, b) => { if (!lone()) return null; const p = el("p", "fun__say"); funnel(() => FUN.bar(p, o, b)); return p; };
  AR.fun.crew = o => { const at = el("div", "fun"); funnel(() => at.replaceChildren(FUN.crew(o))); return at; };      /* only the way into a group, as a card of the page: a name, a number, a code, the link. o: {k, lg, title, line, after: once it is up and the pop out is closed}. /knockout shows it while nothing can be picked */
  /* a page a whole chat plays together ends with a seat for everybody (club.js, what o is stands there). An empty node that fills itself, and AR.club.tap(o) for a button. No signal: it stays empty */
  const later = (name, src) => new Promise((ok, no) => { if (window[name]) return ok(); const s = el("script"); s.src = src; s.onload = () => ok(); s.onerror = () => { s.remove(); no(new Error("late")); }; document.head.append(s); }), clubs = () => later("CHAIRS", "/chairs.js").then(() => later("CLUB", "/club.js"));
  /* one of my picks missed by a hair: a door to its movie (robbed-door.js, /robbed). list: [[line, side], ...], only the ones that lost. o there. The files come only when a number was close, else the node stays away */
  AR.hair = l => { if (!l) return Infinity; let v = l.now && typeof l.now.v === "number" ? l.now.v : NaN; if (l.kind === "spread"){ const s = (Array.isArray(l.score) ? l.score.map(x => x[1]) : String(l.now && l.now.text || "").match(/\d+/g) || []).map(Number); v = s.length === 2 ? Math.abs(s[0] - s[1]) : NaN; } const d = Math.abs(v - Math.abs(l.line)); return d >= 0 ? d : Infinity; };      /* how far a number was from its line. A spread has no number of its own, its two scores say it */
  AR.robbed = (list, o) => { const at = h("div", "robd"), near = (list || []).filter(([l]) => AR.hair(l) < (!l ? 0 : l.kind === "spread" ? 2 : l.line > 60 ? 12 : 4)); at.hidden = true; if (near.length) later("ROB", "/robbed-brain.js").then(() => later("ROBD", "/robbed-door.js")).then(() => ROBD(at, near, o)).catch(() => at.remove()); return at; };
  AR.club = o => { const at = h("div", "club"); at.again = () => {}; clubs().then(() => CLUB.card(at, o)).catch(() => at.remove()); return at; }; AR.club.tap = o => clubs().then(() => CLUB.tap(o)).catch(() => { location.href = "/knockout"; }); AR.club.word = o => clubs().then(() => CLUB.word(o));
  addEventListener("load", () => setTimeout(() => { if (AR.store.get("fun_crew") || (lone() && (/^[a-z]/.test(EX.q.get("v") || "") || EX.q.has("crew") || /instagram|tiktok|musical_ly|bytedance/i.test(navigator.userAgent)))) funnel(() => {}); }, 700));
  /* What to play next: tiles for the daily games not played yet today */
  AR.next = except => { const box = h("section", "nexts"); (async () => { let me = null; try { me = await AR.arcade("me"); } catch (_) {} const done = (me && me.played) || {}, left = AR.GAMES.filter(g => g.k !== except && g.kind === "daily" && !done[g.k]).slice(0, 3), go = AR.GAMES.filter(g => g.k !== except && g.kind !== "daily"), list = left.length > 2 ? left : left.concat(go.filter(g => g.k === "scramble"), go.filter(g => g.k !== "scramble")).slice(0, 3); box.append(h("div", "hd", el("h2", null, left.length ? "Next up" : "Keep going"), Object.assign(el("a", null, "All games"), {href:"/games"})), h("div", "tiles", ...list.map(g => AR.tile(g)))); })(); return box; };
  AR.tile = (g, o) => { o = o || {}; const a = h("a", "tile tile--" + g.k + (o.done ? " is-done" : ""), h("span", "tile__s", AR.sticker(g.k)), h("span", "tile__t", el("b", null, g.name), el("small", null, o.text || g.text)), o.done ? h("span", "tile__ok", ico("check")) : null); a.href = g.path; return a; };
  /* the little guy in the top bar: whoever is signed in on this device. Again after a login without a reload */
  AR.face = async () => { const at = document.querySelector("[data-guy]"); if (!at || !window.STK) return; const u = await EX.me().catch(() => null); if (u) at.replaceChildren(AR.guy({id:u.id, me:true})); };
  AR.face();
  /* The server was away when a page opened: every page has a button "Try again" then, and it is pressed by itself every twenty seconds or so (never by all phones at once), so nobody sits in
     front of an error that is long over. In a pop out nothing happens by itself, and a chat message that did not go out waits for its writer */
  setInterval(() => { if (document.hidden || HS.left()) return; const b = [...document.querySelectorAll("button:not(.ms__again)")].find(x => x.textContent.trim() === "Try again" && !x.disabled && x.offsetWidth && !x.closest("dialog")); if (b) b.click(); }, 17e3 + Math.random() * 6e3);
  document.addEventListener("touchstart", () => {}, {passive:true});      /* an iPhone shows a button going down only when the page listens for touches */
  /* What is around the pages (shell.js): works without a connection, goes on the home screen, makes sounds. Loaded last, nobody waits for it */
  AR.snd = () => {}; addEventListener("load", () => setTimeout(() => { const s = document.createElement("script"); s.src = "/shell.js"; s.async = true; document.body.append(s); }, 900));
})();
