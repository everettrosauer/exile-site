/* How it works (/rules). The page is plain text first: everything here only makes it livelier.
   Nothing on this page is saved, stored or sent anywhere. The amount slider is a toy and never leaves the page. */
(function(){
  "use strict";

  /* ============================================================================================
     THE RULES, AS THEY ARE LIVE TODAY. Every number on this page comes from this one object.
     Change a number here and the examples, the sliders and the text marked data-n="key" all follow.
     The same values are also typed into rules.html inside <span data-n="key"> so the page reads right
     with JavaScript off: after a change here, search rules.html for data-n="key" and fix the text there
     too (tools/uitest/howcheck.mjs fails when the two disagree).
     ============================================================================================ */
  var RULES = {
    base: 100,                 /* every week starts here */
    perPick: 20,               /* a bet scores perPick x (result minus fair chance): a 50% pick is +10 or minus 10 */
    cap: 20,                   /* the most one slot can win or lose */
    captain: 2,                /* the Captain counts this many times */
    lineup: ["Lock", "Toss up", "Long shot", "Flex", "Flex"],
    lockMin: 60,               /* a Lock is this % or better */
    tossMin: 35,               /* a Toss up runs from this % to lockMin. Under it is a Long shot */
    /* stocks, funds and coins: scored against the name's own normal week. A move as big as its normal week is worth normalPts. */
    normalPts: 12,
    calmWeek: 3, jumpyWeek: 6, coinWeek: 8,      /* three sample names for the page: how far each moves in a normal week, in percent */
    normalMin: 1,              /* a name that moves less than this % in a normal week cannot be played */
    normalDays: 20,            /* and it needs this many days of prices */
    undoMinutes: 10,           /* how long a locked bet can be taken back */
    /* the week, from newFrom on. The week that is live when this page ships still runs the old way (oldEnds). */
    newFrom: "December 14", oldEnds: "Sunday night",
    weekFrom: "Tuesday", weekTo: "Tuesday", weekAt: "12:00 am", zone: "New York time",
    deadline: "Sunday at 1:00 pm",       /* lineups lock */
    stocksEnd: "Monday at 4:00 pm",
    playersMin: 2, playersMax: 12, weeksMin: 2, weeksMax: 12,
    recheckHours: 12, missHours: 72, voidHours: 72, lateSlipDays: 7, rulingDays: 7, sameGameLift: 15, slipAge: 21,
    chanceMin: 5, chanceMax: 95,      /* the "try a pick" slider */
    amountMin: 1, amountMax: 1000     /* the amount slider. It changes nothing, which is the point */
  };

  var root = document.documentElement, $ = function(id){ return document.getElementById(id); };
  var calm = false; try { calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) {}

  /* ---------- the real rule ---------- */
  var clamp = function(x){ return Math.max(-RULES.cap, Math.min(RULES.cap, x)); };
  var hit = function(p){ return clamp(RULES.perPick * (1 - p / 100)); };        /* p is the fair chance, in percent */
  var miss = function(p){ return clamp(RULES.perPick * (0 - p / 100)); };
  var moved = function(kind, pct){ return clamp(RULES.normalPts * pct / RULES[kind + "Week"]); };        /* kind: calm, jumpy or coin */
  var rate = function(kind){ return RULES.normalPts / RULES[kind + "Week"]; };                           /* points for each 1% */
  /* One sample result, written short: h70 a hit at 70%, m50 a miss at 50%, s2.4 a calm stock that moved 2.4%,
     l for a jumpy stock, c for a coin, 0 for an empty slot. A star at the end makes it the Captain. */
  function term(t){
    t = String(t || "0"); var cap = /\*$/.test(t); if (cap) t = t.slice(0, -1);
    var k = t.charAt(0), v = parseFloat(t.slice(1)) || 0;
    var x = k === "h" ? hit(v) : k === "m" ? miss(v) : k === "s" ? moved("calm", v) : k === "l" ? moved("jumpy", v) : k === "c" ? moved("coin", v) : 0;
    return cap ? x * RULES.captain : x;
  }
  var sum = function(list){ return String(list).split(",").reduce(function(a, t){ return a + term(t); }, 0); };

  /* ---------- numbers as text ---------- */
  var r1 = function(n){ return Math.round(n * 10) / 10; };
  var sign = function(n){ return n > 0 ? "+" : n < 0 ? "−" : ""; };
  var pts = function(n){ n = r1(n); return sign(n) + Math.abs(n).toFixed(1); };                         /* +5.0 */
  var pts0 = function(n){ n = r1(n); return sign(n) + Math.abs(n).toFixed(1).replace(/\.0$/, ""); };    /* +5 */
  var week = function(n){ n = r1(RULES.base + n); return (n < 0 ? "−" : "") + Math.abs(n).toFixed(1); };
  var plain = function(n){ return typeof n === "number" ? n.toLocaleString("en-US") : String(n); };
  var WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  var word = function(n){ return WORDS[n] || String(n); };
  var Word = function(n){ var w = word(n); return w.charAt(0).toUpperCase() + w.slice(1); };

  /* The text for one data-n key. */
  function val(key){
    var i = key.indexOf(":"), k = i < 0 ? key : key.slice(0, i), a = i < 0 ? "" : key.slice(i + 1);
    if (k === "pt") return pts(term(a));
    if (k === "pt0") return pts0(term(a));
    if (k === "week") return week(sum(a));
    if (k === "cnt") return String(Math.round((a.charAt(0) === "h" ? parseFloat(a.slice(1)) : 100 - parseFloat(a.slice(1))) / 10));      /* of ten picks at that chance */
    if (k === "net"){ var p = parseFloat(a); return pts0((p / 10) * hit(p) + ((100 - p) / 10) * miss(p)); }
    if (k === "capCaptain") return plain(RULES.cap * RULES.captain);
    if (k === "half") return plain(RULES.perPick / 2);                                   /* what a 50% pick wins or loses */
    if (k === "rate") return (Math.round(rate(a) * 10) / 10).toFixed(1).replace(/\.0$/, "");      /* rate:calm is points for each 1% */
    if (k === "slotsWord") return word(RULES.lineup.length);
    if (k === "SlotsWord") return Word(RULES.lineup.length);
    if (k === "flexWord") return word(RULES.lineup.filter(function(s){ return s === "Flex"; }).length);
    if (Object.prototype.hasOwnProperty.call(RULES, k) && typeof RULES[k] !== "object") return plain(RULES[k]);
    return null;
  }
  function fill(){
    document.querySelectorAll("[data-n]").forEach(function(n){ var v = val(n.getAttribute("data-n")); if (v !== null) n.textContent = v; });
  }

  /* A number that counts to its new value. With reduced motion it is just set. */
  function count(node, from, to, text, ms){
    if (calm || !window.requestAnimationFrame || from === to){ node.textContent = text(to); return; }
    var t0 = null, id = (node.__c = (node.__c || 0) + 1);
    var step = function(t){
      if (node.__c !== id) return;
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / (ms || 420)), e = 1 - Math.pow(1 - k, 3);
      node.textContent = text(k < 1 ? from + (to - from) * e : to);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  var fillOf = function(input){ var lo = Number(input.min), hi = Number(input.max); input.style.setProperty("--fill", ((Number(input.value) - lo) / (hi - lo) * 100) + "%"); };
  var replay = function(node, cls){ node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

  /* ---------- 2. a week in three taps ---------- */
  function steps(){
    var all = [].slice.call(document.querySelectorAll("#hw-steps .hw-step")), touched = false, duel = $("hw-duel");
    var weeks = duel.getAttribute("data-weeks").split(";").map(function(w){ return w.split("|"); }), at = 0;
    function paintDuel(){
      var a = sum(weeks[at][0]), b = sum(weeks[at][1]);
      $("hw-duel-ap").textContent = week(a); $("hw-duel-bp").textContent = week(b);
      $("hw-duel-a").classList.toggle("is-win", a > b); $("hw-duel-b").classList.toggle("is-win", b > a);
      $("hw-duel-v").textContent = a > b ? "You win the week." : b > a ? "Jake wins the week." : "Equal points. A tie.";
    }
    function on(i, byHand){
      all.forEach(function(b, j){ b.classList.toggle("is-on", j === i); });
      replay(all[i], "is-play");
      if (byHand && all[i] === duel){ at = (at + 1) % weeks.length; paintDuel(); }
    }
    all.forEach(function(b, i){ b.addEventListener("click", function(){ touched = true; on(i, true); }); });
    paintDuel();
    return function play(){                                   /* once, when the section first comes into view */
      if (calm || touched) return;
      [0, 1, 2].forEach(function(i){ setTimeout(function(){ if (!touched) on(i, false); }, 250 + i * 1000); });
    };
  }

  /* ---------- 3. try a pick, and 4. the amount that changes nothing ---------- */
  function pick(){
    var range = $("pk-range"), chance = Number(range.value), out = "hit", shown = hit(chance), moves = 0, lastAmt = null;
    range.min = RULES.chanceMin; range.max = RULES.chanceMax;
    var amt = $("mn-range"); amt.min = RULES.amountMin; amt.max = RULES.amountMax;
    function paint(run){
      var h = hit(chance), m = miss(chance), now = out === "hit" ? h : m;
      $("pk-chance").textContent = chance + "%";
      $("pk-hit").textContent = pts(h); $("pk-miss").textContent = pts(m);
      $("pk-hit-b").setAttribute("aria-pressed", String(out === "hit")); $("pk-miss-b").setAttribute("aria-pressed", String(out === "miss"));
      range.setAttribute("aria-valuetext", chance + "% chance. A hit scores " + pts(h) + ", a miss scores " + pts(m) + ".");
      fillOf(range);
      document.querySelectorAll(".hw-pre button").forEach(function(b){ b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-p")) === chance)); });
      $("pk-mark").style.left = (50 + now / RULES.cap * 50) + "%";
      $("pk-mark").className = now > 0 ? "is-up" : now < 0 ? "is-down" : "";
      if (run) count($("pk-week"), shown, now, week, 480); else $("pk-week").textContent = week(now);
      shown = now;
      /* the money section scores the same pick */
      $("mn-pick").textContent = "Same pick, " + chance + "% chance";
      $("mn-hit").textContent = pts(h); $("mn-miss").textContent = pts(m);
    }
    range.addEventListener("input", function(){ chance = Number(range.value); paint(false); });
    document.querySelectorAll(".hw-pre button").forEach(function(b){ b.addEventListener("click", function(){ chance = Number(b.getAttribute("data-p")); range.value = chance; paint(true); }); });
    $("pk-hit-b").addEventListener("click", function(){ out = "hit"; paint(true); });
    $("pk-miss-b").addEventListener("click", function(){ out = "miss"; paint(true); });

    /* The amount: it moves a number and a bar, and that is all it does. The points are never touched from here. */
    function paintAmt(byHand){
      var v = Number(amt.value);
      if (byHand && v !== lastAmt){ moves++; replay($("mn-pinned"), "is-held"); }
      lastAmt = v;
      $("mn-amt").textContent = plain(v);
      $("mn-moves").textContent = plain(moves);
      $("mn-amt").style.setProperty("--grow", String((v - RULES.amountMin) / (RULES.amountMax - RULES.amountMin)));      /* the number gets bigger. The points do not */
      amt.setAttribute("aria-valuetext", "Amount " + plain(v) + ". The points do not change.");
      fillOf(amt);
    }
    amt.addEventListener("input", function(){ paintAmt(true); });
    document.querySelectorAll(".hw-ends button").forEach(function(b){ b.addEventListener("click", function(){ amt.value = b.getAttribute("data-a") === "min" ? RULES.amountMin : RULES.amountMax; paintAmt(true); }); });
    paint(false); paintAmt(false);
  }

  /* ---------- 5. five slots and a Captain ---------- */
  function slots(){
    var rows = [].slice.call(document.querySelectorAll("#hw-slots-list li")), sel = 0, cap = -1, total = sum(rows.map(function(r){ return r.getAttribute("data-t"); }).join(","));
    var btn = $("hw-cap");
    function paint(run){
      var t = 0;
      rows.forEach(function(r, i){
        var x = term(r.getAttribute("data-t")) * (i === cap ? RULES.captain : 1); t += x;
        var b = r.querySelector(".hw-slot");
        r.classList.toggle("is-sel", i === sel); r.classList.toggle("is-cap", i === cap);
        b.setAttribute("aria-pressed", String(i === sel));
        var n = b.querySelector("b"); n.textContent = pts(x); n.className = "num" + (x > 0 ? " pos" : x < 0 ? " neg" : "");
      });
      btn.setAttribute("aria-pressed", String(cap === sel));
      $("hw-cap-t").textContent = cap === sel ? "Captain. Counts double" : "Make it Captain";
      if (run) count($("hw-total"), total, t, week, 480); else $("hw-total").textContent = week(t);
      total = t;
    }
    rows.forEach(function(r, i){ r.querySelector(".hw-slot").addEventListener("click", function(){ sel = i; paint(false); }); });
    btn.addEventListener("click", function(){ cap = cap === sel ? -1 : sel; paint(true); if (cap === sel) replay(rows[sel].querySelector(".hw-slot"), "is-pop"); });
    paint(false);
  }

  /* ---------- 6. stocks and crypto: the same move, three names, each against its own normal week ---------- */
  function markets(){
    var range = $("mk-range");
    function paint(){
      var v = Number(range.value);
      $("mk-move").textContent = sign(v) + Math.abs(v).toFixed(1).replace(/\.0$/, "") + "%";
      [["mk-stock", "calm"], ["mk-lev", "jumpy"], ["mk-coin", "coin"]].forEach(function(p){
        var x = moved(p[1], v), n = $(p[0]); n.textContent = pts(x); n.className = "num needs-js" + (x > 0 ? " pos" : x < 0 ? " neg" : "");
      });
      range.setAttribute("aria-valuetext", "A move of " + $("mk-move").textContent);
      fillOf(range);
    }
    range.addEventListener("input", paint); paint();
  }

  /* ---------- 7. ten picks each way: a dot is as big as the points it stands for ---------- */
  function fair(){
    document.querySelectorAll(".hw-dots").forEach(function(row){
      var p = Number(row.getAttribute("data-dots")), size = function(x){ return (8 + Math.abs(x) / RULES.perPick * 26).toFixed(1) + "px"; };
      [].forEach.call(row.children, function(d, i){ d.style.setProperty("--s", size(d.className === "h" ? hit(p) : miss(p))); d.style.setProperty("--i", String(i)); });
    });
  }

  /* ---------- the bar at the top, and what plays when a section comes into view ---------- */
  function scrolling(playSteps){
    var bar = $("hw-bar"), waiting = false;
    var draw = function(){ waiting = false; var max = root.scrollHeight - window.innerHeight; bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0) + ")"; };
    window.addEventListener("scroll", function(){ if (!waiting){ waiting = true; requestAnimationFrame(draw); } }, {passive: true});
    window.addEventListener("resize", draw); draw();
    var parts = [].slice.call(document.querySelectorAll(".hw"));
    var seen = function(s){ if (s.classList.contains("is-seen")) return; s.classList.add("is-seen"); if (s.id === "week") playSteps(); };
    if (!("IntersectionObserver" in window)){ parts.forEach(seen); return; }
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting){ seen(e.target); io.unobserve(e.target); } }); }, {threshold: 0.2});
    parts.forEach(function(s){ io.observe(s); });
  }

  /* ---------- an invite: a pasted link or a bare code both work ---------- */
  function join(){
    var form = $("hw-join"), input = $("hw-code");
    form.addEventListener("submit", function(e){
      var raw = input.value.trim(), m = /[?&]code=([^&#\s]+)/i.exec(raw), code = (m ? m[1] : raw).toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!code){ e.preventDefault(); input.focus(); return; }
      input.value = code;
    });
  }

  /* If "The full rules" is the target of a link, open it. */
  function fullRules(){
    var d = $("hw-full"), open = function(){ if (location.hash === "#full" || location.hash === "#hw-full") d.open = true; };
    window.addEventListener("hashchange", open); open();
    document.querySelectorAll('a[href="#full"]').forEach(function(a){ a.addEventListener("click", function(){ d.open = true; }); });
  }

  try {
    fill();
    var playSteps = steps(); pick(); slots(); markets(); fair(); join(); fullRules();
    root.classList.add("how-on");                 /* only now do the sliders show and the plain lists step aside */
    scrolling(playSteps);
  } catch (e) {
    root.classList.remove("how-on");              /* something is off: the page stays as plain text, which is complete */
    if (window.console && console.warn) console.warn("How it works: staying plain.", e);
  }
  window.EXILE = window.EXILE || {}; window.EXILE.RULES = RULES;      /* read only use: the browser check compares the page to this */
})();
