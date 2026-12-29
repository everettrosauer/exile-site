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
  "use strict"; const h = AR.h, ico = AR.ico, LINE = "#0A1440", W = {fish:"Fish", shark:"Shark", bottle:"Bottle"}, TELL = {fish:"Easier. Pays less.", shark:"Harder. Pays more."};
  const svg = (box, inner, cls) => { const t = document.createElement("template"); t.innerHTML = '<svg viewBox="' + box + '" class="' + cls + '" aria-hidden="true"' + (/skw__v/.test(cls) ? ' preserveAspectRatio="none"' : "") + ">" + inner + "</svg>"; return t.content.firstChild; }; let id = 0;
  const DRAW = {
    /* He looks to the right, so he and the shark look at each other over the number */
    fish:k => `<defs><linearGradient id="sk${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFDF7A"/><stop offset=".5" stop-color="#FFA63D"/><stop offset="1" stop-color="#F5702A"/></linearGradient></defs>
      <g stroke="${LINE}" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round"><path d="M40 17C43 5 57 2 68 7L70 20z" fill="#FF8F3A"/><path d="M27 38 6 18C2 28 5 35 11 39 4 44 2 52 6 62z" fill="#FF8F3A"/><path d="M48 58C49 67 58 71 66 67L66 54z" fill="#FF8F3A"/>
      <path d="M22 39C30 17 58 9 78 22 88 28 92 36 91 42 87 58 48 68 22 39z" fill="url(#sk${k})"/><path d="M40 31c5 5 5 12 0 17M52 26c6 7 6 17 0 25" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="4"/><path d="M83 47c-3 3-6 3-9 1" fill="none" stroke-width="3.600"/></g>
      <circle cx="73" cy="31" r="9.500" fill="#fff" stroke="${LINE}" stroke-width="3.600"/><circle cx="76" cy="32" r="5" fill="${LINE}"/><circle cx="78" cy="30" r="1.900" fill="#fff"/><ellipse cx="66" cy="45" rx="4.500" ry="2.600" fill="#FF5C5C" opacity=".55"/>`,
    /* He looks to the left, mouth wide open */
    shark:k => `<defs><linearGradient id="sk${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD8FF"/><stop offset=".55" stop-color="#4A86F5"/><stop offset="1" stop-color="#2F55DB"/></linearGradient></defs>
      <g stroke="${LINE}" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round"><path d="M50 18C53 7 63 1 75 0 71 8 72 15 77 22z" fill="url(#sk${k})"/><path d="M96 34 116 12C119 24 117 33 111 39 118 46 119 56 116 66L93 50z" fill="url(#sk${k})"/>
      <path d="M4 34C16 18 40 12 64 16 82 18 95 26 103 35 104 41 102 46 96 50 82 62 64 70 46 70 32 70 20 65 13 56L38 45z" fill="url(#sk${k})"/><path d="M14 57C21 65 32 70 46 70 62 70 78 64 90 55 72 58 54 58 40 51L37 45.500z" fill="#EAF3FF" stroke="none"/><path d="M4 34 38 45 13 56C9 50 6 43 4 34z" fill="#B3204A"/><path d="M14 50c6-3 11-3 15-1L15 55z" fill="#FF7F9B" stroke="none"/>
      <path d="M58 52C59 64 67 73 79 76 79 66 78 58 74 51z" fill="url(#sk${k})"/><path d="M62 32c-3 5-3 10 0 15M70 31c-3 5-3 11 0 16" fill="none" stroke-width="3.600"/></g>
      <path d="M8 35.500 11 44 15.500 38zM16 38 20 46 24 40.500zM25 41 28.500 47 32 43.200zM16 55 18.500 48 23 52zM24 51.500 27 45.800 31 48.500z" fill="#fff" stroke="${LINE}" stroke-width="1.800" stroke-linejoin="round"/>
      <circle cx="41" cy="29" r="6.500" fill="#fff" stroke="${LINE}" stroke-width="3"/><circle cx="38.500" cy="30" r="3.400" fill="${LINE}"/><path d="M31 20 48 26" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/>`,
    bottle:k => `<defs><linearGradient id="sk${k}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9FF0D8"/><stop offset=".5" stop-color="#4FC9B4"/><stop offset="1" stop-color="#1F8E93"/></linearGradient></defs>
      <g stroke="${LINE}" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round"><path class="ska__ck" d="M39 6h18v13H39z" fill="#D79A56"/><path d="M36 17h24v9H36z" fill="#7FE3CC"/><path d="M39 26h18v14C68 47 74 55 74 66V108C74 115 69 119 62 119H34C27 119 22 115 22 108V66C22 55 28 47 39 40z" fill="url(#sk${k})"/>
      <g class="ska__nt"><path d="M34 62 60 56 66 98 40 104z" fill="#FFF3D2"/><path d="M34 62C29 63 28 69 33 71L41 69M66 98C71 97 72 91 67 89L59 91" fill="#F3DDA6"/><path d="M43 76 58 72.500M45 85 60 81.500" stroke="#C79B4E" stroke-width="3"/></g></g><path d="M29 70v32" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round"/>`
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
  const wave = cls => svg("0 0 240 60", '<path d="M0 14Q15 0 30 14T60 14T90 14T120 14T150 14T180 14T210 14T240 14V60H0z"/>', "skw__v " + cls), fin = () => svg("0 0 60 44", '<path d="M4 42C10 20 26 6 50 3 42 14 42 30 50 42z" fill="#5F93F7" stroke="' + LINE + '" stroke-width="4.500" stroke-linejoin="round"/>', "skw__f");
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
    n.append(pic, h("div", "btd__t", h("h2", null, shut ? "Message in a bottle" : on ? him + " is on your slip" : v.last + ", over 0.5"), h("p", null, shut ? "Somebody washed ashore. All he needs is one " + (one(l) || "of those") + "." : on ? "Over 0.5 " + st + ". Now add somebody braver." : "Over 0.5 " + st + ". Yes, really. The real line is " + l.line + "."), on ? null : AR.btn(shut ? "Pop it" : "Put " + him + " on", "btn btn--small is-go", () => o.on()))); return n;
  }
  window.SHK = {art, mini, dial, dress, offer, pop, door, has, of, say, WORD:W};
})();
