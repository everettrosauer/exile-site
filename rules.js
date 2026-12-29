/* How it works (/rules). The page is plain text first: everything here only makes it livelier.
   Nothing on this page is saved, stored or sent anywhere. The amount slider is a toy and never leaves the page. */
(function(){
  "use strict";

  /* ============================================================================================
     THE RULES, AS THEY ARE LIVE TODAY (rule book 3, December 11, 2026). Every number on this page comes from this object
     and from the scoring functions right under it, which are the server's rule written out again.
     Change a number here and the examples, the sliders and the text marked data-n="key" all follow.
     The same values are also typed into rules.html inside <span data-n="key"> so the page reads right
     with JavaScript off: after a change here, search rules.html for data-n="key" and fix the text there too.
     ============================================================================================ */
  var RULES = {
    max: 100,                  /* the most one pick can score */
    slots: 3,                  /* picks a week, all equal */
    pushPts: 50,               /* a push */
    skipPts: 50,               /* a slot you skip: the same as the average pick. A week with no pick at all is 0 */
    footballSwing: 13.5,       /* one normal swing of an NFL final score, in points. A miss is ranked by how many swings off it landed */
    parlayChance: 14,          /* the sample parlay on this page: three even legs, this % together */
    parlayLegs: 3,
    undoMinutes: 10,           /* how long a locked pick can be taken back */
    /* the week, from newFrom on. The week that is live when this page ships still runs the old way (oldEnds). */
    newFrom: "December 14", oldEnds: "Sunday night",
    weekFrom: "Tuesday", weekTo: "Tuesday", weekAt: "12:00 am", zone: "New York time",
    deadline: "Sunday at 1:00 pm",       /* lineups lock */
    playersMin: 2, playersMax: 40, weeksMin: 1, weeksMax: 18,
    recheckHours: 12, missHours: 72, lateSlipDays: 7, rulingDays: 7, sameGameLift: 15, slipAge: 21,
    chanceMin: 5, chanceMax: 95,      /* the "try a pick" slider */
    amountMin: 1, amountMax: 1000     /* the amount slider. It changes nothing, which is the point */
  };

  var root = document.documentElement, $ = function(id){ return document.getElementById(id); };
  var calm = false; try { calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) {}

  /* ---------- the real rule ----------
     A pick's score is the share of the ways it could have gone that its result beats.
       a hit             100 minus half the chance
       a straight miss   0 up to 100 minus the chance, by how far it landed from the line (z: in normal swings)
       a parlay miss     ranked among every count of legs that could have come in
       no way to measure the middle of the miss range */
  function cdf(x){
    var t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989422804014327 * Math.exp(-x * x / 2);
    var q = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return x >= 0 ? 1 - q : q;
  }
  function inv(p){                                   /* the x with chance p below it on the normal curve (Acklam) */
    if (!(p > 0)) return -8; if (!(p < 1)) return 8;
    var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    var b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    var c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    var d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], lo = 0.02425, q, r;
    if (p < lo){ q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - lo){ q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  var M = RULES.max;
  var hit = function(pct){ return M - M / 2 * pct / 100; };                      /* pct: the fair chance, in percent */
  var missMax = function(pct){ return M * (1 - pct / 100); };
  var missAvg = function(pct){ return missMax(pct) / 2; };
  var close = function(pct, by){ return Math.max(0, Math.min(missMax(pct), M * cdf(inv(1 - pct / 100) - by / RULES.footballSwing))); };   /* a football side or total that missed by `by` points */
  function parlay(k){                                /* the sample parlay with k of its legs in. All of them in is a hit. */
    var n = RULES.parlayLegs, p = RULES.parlayChance / 100, each = Math.pow(p, 1 / n), pmf = [1], i, j, nx, below = 0;
    if (k >= n) return hit(RULES.parlayChance);
    for (i = 0; i < n; i++){ nx = []; for (j = 0; j <= pmf.length; j++) nx.push((j < pmf.length ? pmf[j] * (1 - each) : 0) + (j > 0 ? pmf[j - 1] * each : 0)); pmf = nx; }
    for (i = 0; i < k; i++) below += pmf[i];
    return Math.max(0, Math.min(missMax(RULES.parlayChance), M * (below + pmf[k] / 2)));
  }
  /* One sample result, written short: h68 a hit at 68%, c50/7 a 50% football spread that missed by 7, a52 an average miss at 52%,
     p2 the sample parlay with 2 legs in, s a slot that was skipped (the average pick), 0 nothing at all. */
  function term(t){
    t = String(t || "0"); var k = t.charAt(0), v = t.slice(1).split("/").map(parseFloat);
    return k === "h" ? hit(v[0]) : k === "c" ? close(v[0], v[1] || 0) : k === "a" ? missAvg(v[0]) : k === "p" ? parlay(v[0]) : k === "s" ? RULES.skipPts : 0;
  }
  /* A pick is shown as a whole number. A week is the sum of what its picks show, so the page always adds up. */
  var whole = function(x){ return Math.round(x - 0.001); };
  var sum = function(list){ return String(list).split(",").reduce(function(a, t){ return a + whole(term(t)); }, 0); };

  /* ---------- numbers as text ---------- */
  var pts = function(n){ return String(whole(n)); };
  var plain = function(n){ return typeof n === "number" ? n.toLocaleString("en-US") : String(n); };
  var WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  var word = function(n){ return WORDS[n] || String(n); };
  var Word = function(n){ var w = word(n); return w.charAt(0).toUpperCase() + w.slice(1); };

  /* The text for one data-n key. */
  function val(key){
    var i = key.indexOf(":"), k = i < 0 ? key : key.slice(0, i), a = i < 0 ? "" : key.slice(i + 1), v;
    if (k === "hit") return pts(hit(parseFloat(a)));
    if (k === "missmax") return pts(missMax(parseFloat(a)));
    if (k === "missavg") return pts(missAvg(parseFloat(a)));
    if (k === "close"){ v = a.split(",").map(parseFloat); return pts(close(v[0], v[1])); }
    if (k === "par") return pts(parlay(parseFloat(a)));
    if (k === "sum") return String(sum(a));
    if (k === "zero") return "0";
    if (k === "avg") return plain(M / 2);
    if (k === "hitMin") return plain(M / 2);
    if (k === "weekMax") return plain(M * RULES.slots);
    if (k === "slotsWord") return word(RULES.slots);
    if (k === "SlotsWord") return Word(RULES.slots);
    if (Object.prototype.hasOwnProperty.call(RULES, k) && typeof RULES[k] !== "object") return plain(RULES[k]);
    return null;
  }
  function fill(){
    document.querySelectorAll("[data-n]").forEach(function(n){ var v = val(n.getAttribute("data-n")); if (v !== null && n.textContent !== v) n.textContent = v; });      /* the page already holds these as text: touch only what differs */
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

  /* ---------- 2. one to three picks a week: three taps, and a week against a friend ---------- */
  function steps(){
    var all = [].slice.call(document.querySelectorAll("#hw-steps .hw-step")), touched = false, duel = $("hw-duel");
    var weeks = duel.getAttribute("data-weeks").split(";").map(function(w){ return w.split("|"); }), at = 0;
    function paintDuel(){
      var a = sum(weeks[at][0]), b = sum(weeks[at][1]);
      $("hw-duel-ap").textContent = String(a); $("hw-duel-bp").textContent = String(b);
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

  /* ---------- 3. try a pick, and 7. the amount that changes nothing ---------- */
  function pick(){
    var range = $("pk-range"), by = $("pk-by"), chance = Number(range.value), shown = close(chance, Number(by.value)), moves = 0, lastAmt = null;
    range.min = RULES.chanceMin; range.max = RULES.chanceMax;
    var amt = $("mn-range"); amt.min = RULES.amountMin; amt.max = RULES.amountMax;
    function paint(run){
      var h = hit(chance), top = missMax(chance), d = Number(by.value), c = close(chance, d);
      $("pk-chance").textContent = chance + "%";
      $("pk-hit").textContent = pts(h); $("pk-missmax").textContent = pts(top);
      range.setAttribute("aria-valuetext", chance + "% chance. A hit scores " + pts(h) + ". A miss scores 0 to " + pts(top) + ".");
      fillOf(range); fillOf(by);
      document.querySelectorAll(".hw-pre button").forEach(function(b){ b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-p")) === chance)); });
      $("pk-by-t").textContent = String(d);
      by.setAttribute("aria-valuetext", "Loses by " + d + " points. That miss scores " + pts(c) + ".");
      $("pk-mark").style.left = Math.max(0, Math.min(100, c)) + "%";
      if (run) count($("pk-close"), shown, c, pts, 420); else $("pk-close").textContent = pts(c);
      shown = c;
      /* the money section scores the same pick */
      $("mn-pick").textContent = "Same pick, " + chance + "% chance";
      $("mn-hit").textContent = pts(h); $("mn-miss").textContent = pts(top);
    }
    range.addEventListener("input", function(){ chance = Number(range.value); paint(false); });
    by.addEventListener("input", function(){ paint(false); });
    document.querySelectorAll(".hw-pre button").forEach(function(b){ b.addEventListener("click", function(){ chance = Number(b.getAttribute("data-p")); range.value = chance; paint(true); }); });

    /* The amount: it moves a number and a bar, and that is all it does. The points are never touched from here. */
    function paintAmt(byHand){
      var v = Number(amt.value);
      if (byHand && v !== lastAmt){ moves++; replay($("mn-pinned"), "is-held"); }
      lastAmt = v;
      $("mn-amt").textContent = "$" + plain(v);
      $("mn-moves").textContent = plain(moves);
      $("mn-amt").style.setProperty("--grow", String((v - RULES.amountMin) / (RULES.amountMax - RULES.amountMin)));      /* the number gets bigger. The points do not */
      amt.setAttribute("aria-valuetext", "Amount " + plain(v) + " dollars. The points do not change.");
      fillOf(amt);
    }
    amt.addEventListener("input", function(){ paintAmt(true); });
    document.querySelectorAll(".hw-ends button").forEach(function(b){ b.addEventListener("click", function(){ amt.value = b.getAttribute("data-a") === "min" ? RULES.amountMin : RULES.amountMax; paintAmt(true); }); });
    paint(false); paintAmt(false);
  }

  /* ---------- 3b. a parlay: tap a leg to flip it, and the score follows the count of legs in ---------- */
  function legs(){
    var all = [].slice.call(document.querySelectorAll("#hw-legs .hw-leg")), shown = null;
    function paint(run){
      var k = all.filter(function(b){ return b.getAttribute("aria-pressed") === "true"; }).length, x = parlay(k);
      all.forEach(function(b){ var on = b.getAttribute("aria-pressed") === "true"; b.classList.toggle("is-in", on); b.querySelector("em").textContent = on ? "Hit" : "Miss"; });
      $("hw-legs-k").textContent = k + " of " + all.length;
      var n = $("hw-legs-pts"); n.className = "d" + (k === all.length ? " pos" : k === 0 ? " neg" : "");
      if (run && shown !== null) count(n, shown, x, pts, 420); else n.textContent = pts(x);
      shown = x;
    }
    all.forEach(function(b){ b.addEventListener("click", function(){ b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); paint(true); }); });
    paint(false);
  }

  /* ---------- 3c. ten picks each way: a dot is as big as the points it stands for ---------- */
  function fair(){
    document.querySelectorAll(".hw-dots").forEach(function(row){
      var p = Number(row.getAttribute("data-dots")), size = function(x){ return (8 + Math.abs(x) / M * 28).toFixed(1) + "px"; };
      [].forEach.call(row.children, function(d, i){ d.style.setProperty("--s", size(d.className === "h" ? hit(p) : missAvg(p))); d.style.setProperty("--i", String(i)); });
    });
  }

  /* ---------- 4. the live tracker: a made up game, one drive at a time ---------- */
  function tracker(){
    var rows = [].slice.call(document.querySelectorAll("#hw-tk [data-leg]")), at = 0;
    /* each frame: the clock line, the parlay's live chance, the win chance, the swing line, then one [state, text, bar %] per leg */
    var F = [
      ["DAL 17, SEA 20. 9:40 left in the 3rd", 31, 34, "If Smith-Njigba gets to 6 catches, your win chance goes to 47%.", [["on", "Up by 3", 70], ["in", "Hit", 100], ["", "62 of 80", 77], ["", "4 of 6", 66]]],
      ["DAL 17, SEA 20. 2:15 left in the 3rd", 44, 43, "If Lamb gets to 80 receiving yards, your win chance goes to 58%.", [["on", "Up by 3", 72], ["in", "Hit", 100], ["", "71 of 80", 89], ["in", "Hit, 6 catches", 100]]],
      ["DAL 17, SEA 27. 11:02 left in the 4th", 71, 62, "If Lamb gets to 80 receiving yards, your win chance goes to 79%.", [["on", "Up by 10", 88], ["in", "Hit", 100], ["", "78 of 80", 97], ["in", "Hit, 7 catches", 100]]],
      ["DAL 24, SEA 27. Final", 100, 100, "All four legs in. That parlay scores 92 and wins you the week.", [["in", "Hit, won by 3", 100], ["in", "Hit", 100], ["in", "Hit, 94 yards", 100], ["in", "Hit, 8 catches", 100]]]
    ];
    function paint(){
      var f = F[at];
      $("tk-clock").textContent = f[0]; $("tk-chance").textContent = f[1] + "%"; $("tk-win").textContent = f[2] + "%";
      $("tk-bar").style.width = f[2] + "%"; $("tk-swing").textContent = f[3];
      rows.forEach(function(r, i){
        var x = f[4][i]; r.className = x[0] ? "is-" + x[0] : "";
        r.querySelector("em").textContent = x[1]; r.querySelector("i").style.setProperty("--w", x[2] + "%");
      });
      $("tk-step").textContent = at === F.length - 1 ? "Final. Tap to play it again." : "Sample game. Made up.";
      $("tk-next").querySelector("span").textContent = at === F.length - 1 ? "Play it again" : "Play the next drive";
    }
    $("tk-next").addEventListener("click", function(){ at = (at + 1) % F.length; paint(); });
    paint();
  }

  /* ---------- 5. a special event board: tap lines, see what a hit would score ---------- */
  function special(){
    var board = $("hw-sp"), btns = [].slice.call(board.querySelectorAll("button"));
    function paint(){
      var on = btns.filter(function(b){ return b.getAttribute("aria-pressed") === "true"; }), p = 1;
      on.forEach(function(b){ p *= Number(b.getAttribute("data-c")) / 100; });
      $("sp-pts").textContent = on.length ? pts(hit(p * 100)) : "0";
      $("sp-say").textContent = !on.length ? "Tap a line to make your pick." : on.length === 1 ? "One pick. About a " + Math.round(p * 100) + "% chance." : on.length + " leg parlay. About a " + Math.max(1, Math.round(p * 100)) + "% chance.";
    }
    btns.forEach(function(b){ b.addEventListener("click", function(){
      var was = b.getAttribute("aria-pressed") === "true";
      [].forEach.call(b.parentNode.querySelectorAll("button"), function(x){ x.setAttribute("aria-pressed", "false"); });      /* one side of a line at a time */
      b.setAttribute("aria-pressed", String(!was)); paint();
    }); });
    paint();
  }

  /* ---------- the rules as a short list: a sticker, the rule, one line. The thing to poke is folded away under each one until somebody asks for it. Words and order are those of the page,
     so without this script it reads like before ---------- */
  var ROWS = {league:["group", "See a sample table"], picks:["slips", "How a pick gets in"], points:["pickem", "Try a pick"], parlay:["parlay", "Flip a leg"], edge:["iq", "Show me"], live:["sweat", "Watch one"], special:["party", "Tap the board"], fairplay:["lock", "Who checks it"], money:["trophy", "Move the money"]};
  function list(){
    var ids = Object.keys(ROWS).filter($), box = document.createElement("div"); box.className = "hw-rows"; $(ids[0]).before(box);
    var fold = function(s, open){ s.classList.toggle("is-open", open); var b = s.querySelector(".hw-try"); b.setAttribute("aria-expanded", String(open)); b.firstChild.textContent = open ? "Close" : ROWS[s.id][1]; };
    ids.forEach(function(id){
      var s = $(id), say = s.querySelector(".hw__say"), demo = say.nextElementSibling, pic = document.createElement("span"), b = document.createElement("button"); pic.className = "hw-pic"; pic.setAttribute("aria-hidden", "true"); pic.setAttribute("data-k", ROWS[id][0]); say.prepend(pic); demo.id = demo.id || "hw-x-" + id;
      b.type = "button"; b.className = "btn btn--ghost btn--small hw-try"; b.setAttribute("aria-controls", demo.id); b.append(document.createTextNode("")); s.classList.add("hw-row"); say.append(b); box.append(s); fold(s, false);
      b.addEventListener("click", function(){ var open = !s.classList.contains("is-open"); ids.forEach(function(k){ if (k !== id && $(k).classList.contains("is-open")) fold($(k), false); }); fold(s, open); if (open){ s.classList.add("is-seen"); s.scrollIntoView({block:"start", behavior:calm ? "auto" : "smooth"}); if (id === "picks") playDemo(); } });
    });
    var from = function(){ var s = $(location.hash.slice(1)); if (s && s.classList.contains("hw-row")){ if (!s.classList.contains("is-open") && s.id !== ids[0]) s.querySelector(".hw-try").click(); else s.scrollIntoView({block:"start"}); } }; window.addEventListener("hashchange", from); setTimeout(from, 60);
  }
  var playDemo = function(){};
  /* the drawings come after the words */
  function draw(){
    var face = document.createElement("span"); face.className = "hw-face"; face.setAttribute("aria-hidden", "true"); document.querySelector("#hook .hw__in").append(face);
    var put = function(){ if (!window.STK) return; try { face.append(STK.guy("smug", "ref", "cap")); } catch (_) {} document.querySelectorAll(".hw-pic").forEach(function(n){ var k = n.getAttribute("data-k"); try { n.append(k === "lock" ? STK.lock() : k === "trophy" ? STK.trophy() : STK.game(k)); } catch (_) { n.remove(); } }); root.classList.add("hw-drawn"); };
    var next = function(l){ if (!l.length) return put(); var s = document.createElement("script"); s.src = l[0]; s.onload = function(){ next(l.slice(1)); }; s.onerror = put; document.head.append(s); }; next(["/art.js", "/stickers.js"]);
  }

  /* ---------- the bar at the top, and what plays when a section comes into view ---------- */
  function scrolling(playSteps){
    var bar = $("hw-bar"), waiting = false;
    var draw = function(){ waiting = false; var max = root.scrollHeight - window.innerHeight; bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0) + ")"; };
    window.addEventListener("scroll", function(){ if (!waiting){ waiting = true; requestAnimationFrame(draw); } }, {passive: true});
    window.addEventListener("resize", draw); requestAnimationFrame(draw);      /* not now: measuring here would force a full layout inside this script */
    var parts = [].slice.call(document.querySelectorAll(".hw"));
    var seen = function(s){ if (s.classList.contains("is-seen")) return; s.classList.add("is-seen"); if (s.id === "picks") playSteps(); };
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
    var playSteps = steps(); pick(); legs(); fair(); tracker(); special(); join(); fullRules();
    root.classList.add("how-on");                 /* only now do the sliders show and the plain lists step aside */
    playDemo = playSteps; list(); draw(); scrolling(function(){});
  } catch (e) {
    root.classList.remove("how-on");              /* something is off: the page stays as plain text, which is complete */
    if (window.console && console.warn) console.warn("How it works: staying plain.", e);
  }
  window.EXILE = window.EXILE || {}; window.EXILE.RULES = RULES;      /* read only use: the browser check compares the page to this */
})();
