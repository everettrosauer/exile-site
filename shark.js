/* Exile: fish, shark and bottle on the cards (window.SHK).
   A pick can leave the number of its line. The fish is an easier number and the slip pays less, the shark is a harder one and the slip pays more. The bottle is one player a day who only has to get over 0.5.
   The numbers come from AR.alt (pocket.js, the server counts the same). Here is only what it looks like:
     SHK.dial({l, s, x, on, big})   three stops: fish, the line, shark. on(kind) when one is tapped, "" is the line. null when the line has no other numbers
     SHK.dress(card, {l, s, x, fresh})   a card that has a fish or a shark on it: water, the animal at the corner, the new number
     SHK.offer({l, s, on})   the bar after a swipe: his shirt in the middle, one tap makes a fish or a shark of the pick
     SHK.pop({l, seen, on, full})   today's bottle for the pop out: the cork flies, the paper rolls out, on() puts him on the slip. seen: it was open before. full: no seat is left
     SHK.door({l, state, on})   the way there in the feed. state "shut" (nobody knows who is in there), "open", "on" (he is on the slip)
     SHK.art(kind), SHK.mini(kind)   the drawings, big and small
   slips.js decides everything, this file only draws. No clock, nothing is saved. */
(() => {
  "use strict"; const h = AR.h, ico = AR.ico, LINE = "#0b1d15", W = {fish:"Fish", shark:"Shark", bottle:"Bottle"}, TELL = {fish:"Easier. Pays less.", shark:"Harder. Pays more."};
  const svg = (box, inner, cls) => { const t = document.createElement("template"); t.innerHTML = '<svg viewBox="' + box + '" class="' + cls + '" aria-hidden="true"' + (/skw__v/.test(cls) ? ' preserveAspectRatio="none"' : "") + ">" + inner + "</svg>"; return t.content.firstChild; }; let id = 0;
  const DRAW = {
    /* Two plates from an old book about fishing: a trout and a shark, from the side, no faces. He looks to the right, so he and the shark look at each other over the number */
    fish:k => `<defs><linearGradient id="sk${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98f54"/><stop offset=".55" stop-color="#d3b06f"/><stop offset="1" stop-color="#ead9b4"/></linearGradient></defs>
      <g stroke="${LINE}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"><path d="M27 38C20 30 12 23 2 19 6 27 8 32 8 38S6 50 2 57C12 53 20 46 27 38Z" fill="#a67d48"/><path d="M35 24C41 14 53 9 66 11L67 22Z" fill="#a67d48"/><path d="M43 52 38 63C46 64 53 61 58 55Z" fill="#a67d48"/><path d="M66 53 65 62C70 61 74 57 76 52Z" fill="#a67d48"/>
      <path d="M21 38C31 22 49 16 66 19 79 21 88 29 93 38 88 47 79 55 66 57 49 60 31 54 21 38Z" fill="url(#sk${k})"/><path d="M75 25C70 32 70 44 75 51" fill="none"/><path d="M93 38 85 41" fill="none"/></g>
      <path d="M36 31q5 3 1 8M45 27q6 4 1 10M54 25q6 5 1 11M63 25q6 5 1 11M41 42q5 2 2 7M50 41q6 3 1 8M59 41q6 3 1 9" fill="none" stroke="#8a6534" stroke-width="1.700" stroke-linecap="round" opacity=".75"/><circle cx="82.500" cy="34" r="2.700" fill="${LINE}"/>`,
    /* He looks to the left */
    shark:k => `<defs><linearGradient id="sk${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa3ac"/><stop offset="1" stop-color="#5c727d"/></linearGradient></defs>
      <g stroke="${LINE}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"><path d="M97 38C105 31 112 20 118 6 121 19 119 30 113 38 118 45 119 54 117 65 110 58 103 49 97 42Z" fill="url(#sk${k})"/><path d="M50 23C54 11 63 3 76 0 72 9 73 18 79 26Z" fill="url(#sk${k})"/><path d="M85 31 93 24 93 34Z" fill="#5c727d"/><path d="M80 50 84 57 90 47Z" fill="#5c727d"/>
      <path d="M2 38C14 25 36 18 58 20 77 22 91 30 103 39 90 50 74 57 55 58 35 59 14 51 2 38Z" fill="url(#sk${k})"/></g><path d="M7 41.500C20 52 37 57.500 55 56.900 71 56.300 85 51.500 96 43.500 80 47.500 63 48.500 47 46.500 33 45 19 43.500 7 41.500Z" fill="#dcd8cb"/>
      <path d="M44 50C46 61 54 70 67 74 67 65 65 57 60 51Z" fill="#6b818b" stroke="${LINE}" stroke-width="2.200" stroke-linejoin="round"/><path d="M36 30c-2.500 4.500-2.500 9 0 13M42 29.500c-2.500 4.500-2.500 9.500 0 14M48 29.500c-2.500 4.500-2.500 9.500 0 14M10 43.500C16 46 22 46 27 43" fill="none" stroke="${LINE}" stroke-width="1.900" stroke-linecap="round"/><circle cx="21" cy="34" r="2.500" fill="${LINE}"/>`,
    bottle:k => `<defs><linearGradient id="sk${k}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6b9a84"/><stop offset=".5" stop-color="#4a7d66"/><stop offset="1" stop-color="#2f5b47"/></linearGradient></defs>
      <g stroke="${LINE}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"><path class="ska__ck" d="M39 6h18v13H39z" fill="#b39160"/><path d="M36 17h24v9H36z" fill="#5f8f7a"/><path d="M39 26h18v14C68 47 74 55 74 66V108C74 115 69 119 62 119H34C27 119 22 115 22 108V66C22 55 28 47 39 40z" fill="url(#sk${k})"/>
      <g class="ska__nt"><path d="M35 64H61V104H35z" fill="#efe4cc"/><path d="M35 64C30 64 30 71 35 71H41M61 104C66 104 66 97 61 97H55" fill="#dccba4"/><path d="M42 80H54M42 88H54" stroke="#a98a57" stroke-width="2.400"/></g></g>`
  };
  const BOX = {fish:"-2 0 98 74", shark:"0 -4 122 84", bottle:"14 0 68 124"}, art = (kind, cls) => svg(BOX[kind], DRAW[kind](++id), "ska ska--" + kind + (cls ? " " + cls : "")), mini = kind => { const n = h("i", "skm skm--" + kind, art(kind)); n.setAttribute("aria-hidden", "true"); return n; };
  const of = (l, s, x) => AR.alt.of(l.what, l.line, s, x), has = l => l.kind === "prop" && !!AR.alt.near(l.what, l.line), word = s => s === "a" ? "Over " : "Under ";
  const say = (l, s, x) => { const a = x && of(l, s, x); return a ? W[x] + ". " + word(s) + a.n + ". Pays " + a.f + " times as much" : "The line. " + word(s) + l.line; };

  /* ---------- three stops ---------- */
  function dial(o){
    const {l, s} = o; if (!has(l)) return null; const now = o.x === "bottle" ? "" : o.x || "", n = h("div", "skd" + (o.big ? " skd--big" : "") + " is-" + (now || "line")), thumb = h("i", "skd__t");
    n.setAttribute("role", "radiogroup"); n.setAttribute("aria-label", "Number for " + (l.who || l.label)); n.append(thumb); if (o.from !== undefined && o.from !== now && !AR.CALM.matches){ n.classList.replace("is-" + (now || "line"), "is-" + (o.from || "line")); requestAnimationFrame(() => requestAnimationFrame(() => n.classList.replace("is-" + (o.from || "line"), "is-" + (now || "line")))); }
    ["fish", "", "shark"].forEach(k => { const a = k ? of(l, s, k) : null, b = AR.btn("", "skd__b" + (k ? " skd__b--" + k : ""), () => { if (k !== now) o.on(k); }); b.append(k ? mini(k) : h("small", "skd__l", "Line"), h("b", "n", String(k ? a.n : l.line)), o.big && k ? h("em", "n", a.f + "x") : ""); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(k === now)); b.tabIndex = k === now ? 0 : -1; b.dataset.x = k || "line"; b.dataset.k = l.k + "x" + (k || "line"); b.setAttribute("aria-label", say(l, s, k)); n.append(b); });
    n.addEventListener("keydown", e => { const d = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1}[e.key]; if (!d) return; e.preventDefault(); const all = ["fish", "", "shark"], k = all[all.indexOf(now) + d]; if (k !== undefined) o.on(k); }); return n;
  }

  /* ---------- a card with something on it ---------- */
  const wave = cls => svg("0 0 240 60", '<path d="M0 14Q15 0 30 14T60 14T90 14T120 14T150 14T180 14T210 14T240 14V60H0z"/>', "skw__v " + cls), fin = () => svg("0 0 60 44", '<path d="M4 42C10 20 26 6 50 3 42 14 42 30 50 42z" fill="#8296a0" stroke="' + LINE + '" stroke-width="3" stroke-linejoin="round"/>', "skw__f");
  function dress(card, o){
    const {l, s, x} = o, a = x && of(l, s, x); if (!a) return card; card.classList.add("is-alt", "is-" + x); if (o.fresh) card.classList.add("is-bit"); const top = card.querySelector(".kc__art"), num = card.querySelector(".kc__line b"), was = o.was === undefined ? l.line : o.was;
    if (top && x !== "bottle"){ const w = h("span", "skw", wave("skw__v--1"), x === "shark" ? fin() : null, wave("skw__v--2")); top.insertBefore(w, top.querySelector(".kc__tag")); }
    const tag = h("span", "skc", art(x), h("b", "n", x === "bottle" ? "Free" : a.f + "x")); tag.setAttribute("aria-hidden", "true"); card.append(tag); if (num){ num.textContent = String(a.n); if (o.fresh && was !== a.n && !AR.CALM.matches) AR.roll(num, was, a.n, v => (Math.floor(v) + .5).toString()); }
    const vs = card.querySelector(".kc__vs"); if (o.fresh && vs && TELL[x]){ vs.dataset.tell = TELL[x]; vs.classList.add("is-tell"); }      /* what it means, for three seconds, where the opponent stands. Not a toast: that would lie over the number that jumps */
    card.querySelectorAll(".kb").forEach(b => { const p = b.dataset.s, z = of(l, p, x); b.setAttribute("aria-label", (l.who || l.label) + " " + l.what + ". " + word(p) + (z ? z.n : l.line)); }); return card;
  }

  /* ---------- after a swipe: feeling brave? ---------- */
  function offer(o){
    const {l, s} = o; if (!has(l)) return null; const v = AR.view(l), n = h("div", "sko"), him = h("span", "sko__m", ART.jersey(v.mine, v.no, v.g), h("i", null, AR.mark(l, s))), one = k => { const a = of(l, s, k), b = AR.btn("", "sko__b sko__b--" + k, () => { if (n.classList.contains("is-done")) return; n.classList.add("is-done"); b.classList.add("is-on"); o.on(k); }); b.append(mini(k), h("span", "sko__t", h("b", "n", String(a.n)), h("small", null, k === "fish" ? "Easier, " + a.f + "x" : "Harder, " + a.f + "x"))); b.dataset.x = k; b.setAttribute("aria-label", say(l, s, k)); return b; }; AR.dye(him, v.mine || v.t[0], v.g); him.setAttribute("aria-hidden", "true");
    n.setAttribute("role", "group"); n.setAttribute("aria-label", "Another number for " + (l.who || l.label)); n.append(one("fish"), him, one("shark")); return n;
  }

  /* ---------- a message in a bottle. One a day, the same player for everybody ---------- */
  const sea = () => [wave("skw__v--1"), wave("skw__v--2")], one = l => ({points:"point", rebounds:"rebound", assists:"assist", catches:"catch"})[AR.stat(l.what)] || (/yard|yds/.test(l.what) ? "yard" : "");
  function pop(o){
    const {l} = o, v = AR.view(l), st = AR.stat(l.what), him = v.first ? v.first.trim().split(" ")[0] : v.last, flat = AR.CALM.matches || o.seen, go = AR.btn(o.full ? "Your slip is full" : "Put " + him + " on my slip", "btn btn--wide btn--loud" + (o.full ? "" : " is-go"), () => o.on()), shirt = h("span", "btl__j", ART.jersey(v.mine, v.no, v.g)); go.disabled = !!o.full;
    const paper = h("span", "btl__pp", shirt, h("span", "btl__w", h("small", null, v.first || " "), AR.big("btl__n", v.last), h("span", "btl__l", h("s", "n", String(l.line)), h("b", "n", "0.5"), h("em", null, st)), h("small", null, (v.vs ? v.vs + " · " : "") + AR.time(l.starts))), h("span", "btl__st", "Yes, really."));
    const n = h("div", "btl" + (flat ? " is-open is-flat" : ""), h("div", "btl__sc", h("i", "btl__sky"), sea()[0], h("span", "btl__b", art("bottle")), paper, sea()[1]), h("p", "btl__p", "One " + (one(l) || "of those") + " and " + him + " is home. " + him + " counts like any other pick."), go, h("p", "btl__s", "One bottle a day, the same one for everybody. That slip takes " + AR.alt.top + " coins at most."));
    n.querySelector(".btl__sc").setAttribute("role", "img"); n.querySelector(".btl__sc").setAttribute("aria-label", (l.who || l.label) + ". Over 0.5 " + st + ". The real line is " + l.line);
    if (!flat){ setTimeout(() => { n.classList.add("is-shake"); AR.snd("tick"); }, 420); setTimeout(() => { n.classList.remove("is-shake"); n.classList.add("is-open"); AR.snd("cork"); AR.buzz([18, 60, 30]); }, 980); } return n;
  }
  function door(o){
    const {l, state} = o, v = AR.view(l), st = AR.stat(l.what), him = v.first ? v.first.trim().split(" ")[0] : v.last, shut = state === "shut", on = state === "on", n = h("section", "btd pan is-" + state), pic = h("span", "btd__sc", h("i", "btl__sky"), sea()[0], h("span", "btl__b", art("bottle")), shut ? null : h("span", "btd__j", ART.jersey(v.mine, v.no, v.g)), sea()[1]); pic.setAttribute("aria-hidden", "true"); n.dataset.st = state + l.k;
    n.append(pic, h("div", "btd__t", h("h2", null, shut ? "Message in a bottle" : on ? him + " is on your slip" : v.last + ", over 0.5"), h("p", null, shut ? "Somebody washed ashore. All he needs is one " + (one(l) || "of those") + "." : on ? "Over 0.5 " + st + ". Now add somebody braver." : "Over 0.5 " + st + ". Yes, really. The real line is " + l.line + "."), on ? null : AR.btn(shut ? "Pop it" : "Put " + him + " on", "btn btn--small", () => o.on()))); return n;
  }
  window.SHK = {art, mini, dial, dress, offer, pop, door, has, of, say, WORD:W};
})();
