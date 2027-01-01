/* 1 on 1: "I'll take the other side of that." One friend makes five calls on real lines and names a dare ("stake" in the code), the link goes to one buddy,
   and the buddy has the other side of all five. The buddy may steal one call, taps "It's on" and sends the link back, so both have the same fight.
   The link carries everything (#d=...): boards, lines, sides, the number of each line at that time, the stake, first names. No server knows about it.
   Numbers and results come from the boards of the knockout, so a duel settles itself. Every duel this device has seen stays here (AR.store "duels").
   With live links on (room.js) it is one short link for both, and the answer comes by itself: see "live" further down. The code stays the same, it only travels another way.
   A link that comes later may only add an answer: a name, a time and one steal. Calls, numbers, names and dare stay the ones this device saved first (see open).
   Words used below: role "a" is the challenger, always on the left. Role "b" is the buddy, always on the right. Side "a" is over (or yes), "b" is under (or no). */
(function(){
  "use strict";
  const {$, el} = EX, {h, btn, ico} = AR, root = $("duel"), NEED = 5, LEAST = 3, KEEP = "duels", MIN = 60e3, LAP = matchMedia("(min-width:1000px)");
  const liked = () => [EX.q.get("league"), AR.store.get("league")].find(g => g === "nfl" || g === "nba") || "all";
  const S = {view:"", all:null, by:new Map(), board:new Map(), picks:[], stake:null, own:"", league:liked(), more:0, rec:null, d:null, steal:-1, file:null, tick:0, last:"", busy:false, vs:""};
  const say = t => { $("duel-say").textContent = t; }, other = s => s === "a" ? "b" : "a", foe = r => r === "a" ? "b" : "a", snd = (n, o) => { try { AR.snd(n, o); } catch (_) {} };

  /* What the loser does. Free, harmless, done in a day, and it reads on after "The loser". */
  const STAKES = [
    ["Penny", "changes the name in the chat to Penny for a day"], ["Sorry", "sends the winner a voice message with an apology"], ["Poet", "writes a four line poem about the winner"], ["New face", "uses a photo of the winner as profile picture for a day"],
    ["Karaoke", "sings the winner's favorite song in a voice message"], ["Fan club", "says one nice thing about the winner's team every hour today"], ["GIF only", "answers every text with a GIF until midnight"], ["Yes coach", "calls the winner Coach for a whole week"],
    ["Five stars", "writes the winner a five star review in the chat"], ["Picasso", "draws the winner and sends the picture"], ["Your honor", "starts every message with Your Honor for a day"], ["Wake up", "sends the winner a good morning text for three days"],
  ];
  const FACE = [() => STK.penny("happy", true), () => STK.react("😭"), () => STK.react("❤"), () => STK.guy("smug", "x"), () => STK.megaphone(), () => STK.react("👍"), () => STK.react("😂"), () => STK.react("🫡"), () => STK.react("💯"), () => STK.react("👀"), () => STK.react("🐐"), () => STK.guy("sleep", "zz")];

  /* ---------- words from other people: cleaned hard, both when they are typed and when they come out of a link ---------- */
  const EMO = "\\p{Extended_Pictographic}\\u200d\\ufe0f\\u{1F3FB}-\\u{1F3FF}\\u{1F1E6}-\\u{1F1FF}", NOT = new RegExp("[^\\p{L}\\p{M}\\p{N} .'’" + EMO + "]", "gu"), NOTS = new RegExp("[^\\p{L}\\p{M}\\p{N} .,!?'’\"&:()" + EMO + "]", "gu"), DASH = /[\u002d\u005f\u2010-\u2015\u2212]+/g;
  const cutter = window.Intl && Intl.Segmenter ? new Intl.Segmenter("en", {granularity:"grapheme"}) : null, signs = t => cutter ? Array.from(cutter.segment(t), x => x.segment) : Array.from(t), cut = (t, n) => signs(t).slice(0, n).join("");
  const tidy = (t, not) => { try { t = String(t || "").normalize("NFC"); } catch (_) { t = ""; } return t.replace(DASH, " ").replace(not, "").replace(/(\p{M}{2})\p{M}+/gu, "$1").replace(/(^|\s)[\u200d\ufe0f]+/g, "$1").replace(/\u200d+(\s|$)/g, "$1").replace(/\s+/g, " ").trim(); };
  const name_ = t => { let had = false; return cut(tidy(t, NOT).split(" ").filter(w => { if (!/[\p{L}\p{N}]/u.test(w)) return /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u.test(w); if (had) return false; return had = true; }).join(" "), 14).trim(); };      /* the first name and its emoji, never a last name */
  const MONEY = /[$€£¥₹₿¢]|\b(dollars?|bucks?|euros?|quid|cash|money|venmo|pay ?pal|zelle|bitcoins?|btc|crypto|usd|eur|gbp|pesos?|rupees?)\b|\b\d+([.,]\d+)?\s*(pounds?|cents?|grand|yen)\b/i, DRINK = /\b(beers?|vodka|whiske?y|tequila|drunk|chugs?|wine|booze)\b/i;
  const stake_ = t => { const x = cut(tidy(String(t || "").replace(/(https?:|www\.)\S*/gi, ""), NOTS), 60).replace(/[.\s]+$/, "").replace(/^(the )?loser (has to |must )?/i, ""); return x ? (/^[A-Z][a-z]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x) : ""; };
  const stakeOf = d => typeof d.stake === "number" ? STAKES[d.stake][1] : d.stake;

  /* ---------- the code in the link. Read strictly: anything odd and the whole link is called broken ---------- */
  const BOARD = /^(nfl\d\d-(w\d\d?|wc|div|conf|sb)|nba-20\d\d-(0\d|1[0-2])-([0-2]\d|3[01]))$/, whole = (n, a, z) => Number.isInteger(n) && n >= a && n <= z;
  const to64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), from64 = s => new TextDecoder("utf-8", {fatal:true}).decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)));
  function pack(d){
    const b = [...new Set(d.calls.map(c => c.b))], x = [1, d.id, d.from, d.stake, b, d.calls.map(c => [b.indexOf(c.b), c.l, c.s === "a" ? 0 : 1, c.n])];
    if (d.to) x.push([d.to.name, d.to.steal, d.to.at, d.to.out, d.to.tag]); return to64(JSON.stringify(x));
  }
  function read(code){
    try {
      if (!/^[A-Za-z0-9_-]{40,1400}$/.test(code)) return null; const x = JSON.parse(from64(code)); if (!Array.isArray(x) || x[0] !== 1 || x.length < 6 || x.length > 7) return null;
      const [, id, from, stake, boards, calls, to] = x; if (!/^[a-z0-9]{6}$/.test(id) || !Array.isArray(boards) || !boards.length || boards.length > NEED || !boards.every(b => typeof b === "string" && BOARD.test(b)) || !Array.isArray(calls) || calls.length !== NEED) return null;
      const d = {id, from:name_(from) || "A friend", stake:whole(stake, 0, STAKES.length - 1) ? stake : 0, calls:[]}; if (typeof stake === "string"){ const t = stake_(stake); d.stake = t && !MONEY.test(t) && !DRINK.test(t) ? t : 0; }
      for (const c of calls){ if (!Array.isArray(c) || !whole(c[0], 0, boards.length - 1) || typeof c[1] !== "string" || !/^m?\d{1,3}$/.test(c[1]) || (c[2] !== 0 && c[2] !== 1) || typeof c[3] !== "number" || !Number.isFinite(c[3]) || Math.abs(c[3]) > 999 || (c[3] * 2) % 1) return null; d.calls.push({b:boards[c[0]], l:c[1], s:c[2] ? "b" : "a", n:c[3]}); }
      if (new Set(d.calls.map(c => c.b + "." + c.l)).size !== NEED) return null;
      if (to !== undefined){ if (!Array.isArray(to) || to.length !== 5 || !whole(to[1], -1, NEED - 1) || !whole(to[2], 1.7e9, 4e9) || !whole(to[3], 0, 31) || !/^[a-z0-9]{4}$/.test(to[4])) return null; const n = name_(to[0]) || "Your buddy"; d.to = {name:n === d.from ? cut(n, 13) + "2" : n, steal:to[1], at:to[2], out:to[3], tag:to[4]}; }
      return d;
    } catch (_) { return null; }
  }
  const long = d => location.origin + "/duel#d=" + pack(d), url = d => linked(d) ? S.L.Y.url() : long(d), key = d => d.id + (d.to ? "." + d.to.tag : ""), mix = n => { const a = new Uint8Array(n), abc = "abcdefghijkmnpqrstuvwxyz23456789"; crypto.getRandomValues(a); return Array.from(a, x => abc[x % abc.length]).join(""); };

  /* ---------- the duels of this device: {k, code, role, at, sent, paid, res:{a, b, win}} newest first ---------- */
  const book = () => { const a = AR.store.get(KEEP); return Array.isArray(a) ? a.filter(r => r && typeof r.code === "string" && typeof r.k === "string") : []; };
  const keep = rec => AR.store.set(KEEP, [rec].concat(book().filter(r => r.k !== rec.k)).slice(0, 40)), drop = k => AR.store.set(KEEP, book().filter(r => r.k !== k)), rec_ = k => book().find(r => r.k === k) || null;
  const patch = (rec, more) => { Object.assign(rec, more); const a = book(), i = a.findIndex(r => r.k === rec.k); if (i >= 0){ a[i] = rec; AR.store.set(KEEP, a); } };

  /* ---------- the lines ---------- */
  function take(d){
    if (d.now){ const off = Date.parse(d.now) - Date.now(); AR.skew = Math.abs(off) > 90e3 ? off : 0; } const all = [];
    (d.boards || []).forEach(b => { S.board.set(b.id, b); [].concat(b.lines || [], b.more || []).forEach(l => { l.bd = b.id; l.k = b.id + "." + l.id; l.league = l.league || b.league; l.at = Date.parse(l.starts); S.by.set(l.k, l); all.push(l); }); }); return all;
  }
  const ask = async boards => take(await EX.call("knockout", boards ? {action:"lines", boards} : {action:"lines"}, true));
  const lineOf = c => { const l = S.by.get(c.b + "." + c.l); if (!l) return null; if (l.line === c.n) return l;      /* the number both shook hands on is the one that counts */
    const x = Object.assign({}, l, {line:c.n, was:l.line}); if (l.kind === "spread"){ const n = Math.ceil(-c.n); x.what = n > 1 ? "win by " + n + " or more" : "win"; x.label = l.who + " " + x.what; } else { x.a = "Over " + c.n; x.b = "Under " + c.n; } return x; };
  const sideOf = (d, i, role) => { const c = d.calls[i], a = (d.to ? d.to.steal : S.d === d ? S.steal : -1) === i ? other(c.s) : c.s; return role === "a" ? a : other(a); };
  const begun = l => !l || Date.parse(l.starts) <= AR.now() || !!l.now || !!l.result;

  /* One call right now: st is wait, pre, live, done, push or out. win: the role that has it. p: the chance of the challenger. sure: nobody can change it any more. */
  function judge(d, i){
    const c = d.calls[i], l = lineOf(c), mine = sideOf(d, i, "a"), b = S.board.get(c.b), x = {i, l, mine, st:"pre", win:null, p:.5, v:null, sure:false, why:""};
    if (!l) return Object.assign(x, b ? {st:"out", sure:true, why:"That line is gone"} : {st:"wait"});
    if (d.to && Date.parse(l.starts) <= d.to.at * 1000) return Object.assign(x, {st:"out", sure:true, why:"Started before the bell"});      /* the clock decides, not the bits in the link: anybody could write those */
    const n = l.now, post = !!(n && n.state === "post") || !!(b && b.status === "final"); x.v = n ? n.v : null; let r = l.result;
    if (r === "void") return Object.assign(x, {st:"push", sure:true, why:l.why || "No result"});
    if (l.was !== undefined){ r = null; if (l.kind !== "spread"){ if (n && n.v !== null && n.v !== undefined) r = n.v > c.n ? "a" : post ? (n.v < c.n ? "b" : "even") : null; } else { const m = gap(l); if (post && m !== null) r = m > -c.n ? "a" : m < -c.n ? "b" : "even"; } if (post && !r) r = "even"; }
    else if (!r && post && n && n.v === c.n) r = "even";
    if (r === "even") return Object.assign(x, {st:"push", sure:true, why:"Right on the number"});
    if (r) return Object.assign(x, {st:"done", win:r === mine ? "a" : "b", p:r === mine ? 1 : 0, sure:post});
    if (n){ const p = typeof n.p === "number" ? Math.max(0, Math.min(1, n.p)) : .5; return Object.assign(x, {st:"live", p:mine === "a" ? p : 1 - p}); }
    return Date.parse(l.starts) <= AR.now() ? Object.assign(x, {st:"live", soon:true}) : x;
  }
  /* how far his team is ahead, from "MIL 87, ORL 99" */
  const gap = l => { const m = /^\s*([A-Z]{2,4}) (\d+), ([A-Z]{2,4}) (\d+)/.exec(l.now && l.now.text || ""), t = AR.view(l).mine; return !m ? null : m[1] === t ? m[2] - m[4] : m[3] === t ? m[4] - m[2] : null; };
  function score(d){
    const c = d.calls.map((_, i) => judge(d, i)), n = f => c.filter(f).length, a = n(x => x.win === "a"), b = n(x => x.win === "b"), open = n(x => x.st === "pre" || x.st === "live" || x.st === "wait"), sa = n(x => x.win === "a" && x.sure), sb = n(x => x.win === "b" && x.sure), loose = n(x => !x.sure), over = !!d.to && (!loose || Math.abs(sa - sb) > loose), play = c.filter(x => x.st !== "out" && x.st !== "push" && x.st !== "wait");
    return {c, a, b, open, over, win:over ? (sa > sb ? "a" : sb > sa ? "b" : "") : null, live:c.some(x => x.st === "live"), begun:c.some(x => x.st === "live" || x.st === "done"), pull:play.length ? play.reduce((s, x) => s + (x.p * 2 - 1), 0) / play.length : 0};
  }

  /* ---------- the two guys. The challenger is always the sage one on the left (his side is slate), the buddy the brass one on the right (tobacco) ---------- */
  /* the kit's own dice for a look, rolled here first, so that each side keeps its color and the two never wear the same hat. 5 and 8 are the mohawk and the paper hat: not at this table */
  const LOOK = ["cob", "sky", "vio", "teal", "ice", "cob"], dress = who => { let n = 2166136261; for (const q of String(who)) n = Math.imul(n ^ q.charCodeAt(0), 16777619) >>> 0; const roll = m => { n = Math.imul(n ^ n >>> 13, 1540483477) >>> 0; return (n >>> 5) % m; }; const c = LOOK[roll(6)]; roll(4); return {c, hat:roll(10)}; };
  const idOf = (name, role, not) => { for (let i = 0; i < 400; i++){ const x = dress(name + "." + i); if (x.c === (role === "a" ? "sky" : "teal") && x.hat !== not && x.hat !== 5 && x.hat !== 8) return name + "." + i; } return name; };
  const who_ = (d, role) => role === "a" ? idOf(d.from, "a") : idOf(d.to ? d.to.name : "You", "b", dress(idOf(d.from, "a")).hat);
  const nameOf = (d, role) => role === "a" ? d.from : d.to ? d.to.name : "You", head = (d, role, mood) => STK.guy(mood || "smug", who_(d, role));
  const NS = "http://www.w3.org/2000/svg", WIDE = /[^\u0000-\u024f]/;
  const loud = (cls, t) => { const n = AR.big(cls, t); if (WIDE.test(t)) n.style.setProperty("--em", (signs(t).reduce((s, x) => s + (WIDE.test(x) ? 112 : 45), 0) / 100).toFixed(2)); return n; };
  const faces = (d, more) => h("div", "du-face", h("span", "du-face__a", head(d, "a")), h("span", "du-face__b", head(d, "b")), h("b", "du-vs", "VS"), more || null);
  /* a man who leans back into the rope, drawn for the left side: his light, his legs, his shirt in the color of his side, and two arms on the rope. His head comes from the sticker sheet */
  const glow = r => { const n = el("i"); n.style.cssText = `position:absolute;${r === "a" ? "left" : "right"}:calc(var(--s,5.500cqw) - var(--m) * .07);bottom:calc(2.4cqw + var(--m) * .27);width:calc(var(--m) * .9);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 34% 30%,#7aa98f,#467560 92%)`; return n; };   /* the light stands still, so the one who loses is pulled out of it */
  const SHIRT = {a:["#d3e1e0", "#7b9ca5", "#3a525b"], b:["#f8e9bf", "#d0a860", "#7a582b"]}, EDGE = "#d9e4c9";
  const neck = n => { n.style.cssText = "left:2%;top:-9.500%;width:54%"; return n; };
  function puller(r){
    const s = document.createElementNS(NS, "svg"), [hi, mid, lo] = SHIRT[r], id = "du-" + r, lt = r === "a" ? 1 : -1; s.setAttribute("viewBox", "0 0 210 220"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "du-man");
    const L = (d, w, c, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ` opacity="${o}"` : ""}/>`, shoe = (x, y, t) => `<g transform="translate(${x} ${y}) rotate(${t})"><path d="M-12-12H5C8-5 14-2 22 0 30 2 31 8 30 12H-14C-17 5-16-5-12-12Z" fill="#eae0c8"/><path d="M-15 8H30V12H-14.500Z" fill="#8f8a70"/></g>`, grad = (x, a, b, c) => `<linearGradient id="${id}${x}" x1="${lt > 0 ? 0 : 1}" y1="0" x2="${lt > 0 ? 1 : 0}" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".46" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
    s.innerHTML = `<defs>${grad("t", hi, mid, lo)}</defs>`
      + L("M78 96L126 118 172 113", 15, "#0f3024") + L("M84 160L128 168 145 196", 22, "#1f4434") + shoe(152, 203, -14) + L("M78 160L104 181 99 200", 22, "#2a5342") + shoe(104, 207, -6)
      + `<path d="M31 82C38 64 78 60 93 76L115 148C109 166 74 176 62 166Z" fill="url(#${id}t)"/><path d="M33 82C40 68 56 65 70 66" fill="none" stroke="#fffaf0" stroke-width="2.200" stroke-linecap="round" opacity=".7"/>`
      + L("M56 97L98 133 145 115", 17, "#123a2c") + L("M50 91L96 127 142 109", 1.800, EDGE, .75) + L("M56 96L76 113", 24, mid) + L("M50 87L74 106", 2, "#fffaf0", .6) + `<circle cx="147" cy="113" r="12" fill="#123a2c"/><circle cx="173" cy="112" r="11" fill="#123a2c"/><path d="M137 108Q141 101 149 101M164 105Q168 101 175 101" fill="none" stroke="${EDGE}" stroke-width="1.800" stroke-linecap="round" opacity=".8"/>`; return s;
  }

  /* ---------- a call as a row: the challenger's side, the man, the buddy's side, and a bar that fills toward the line ---------- */
  const short = (l, s) => l.kind === "spread" ? (s === "a" ? "Yes" : "No") : s === "a" ? "Over" : "Under";
  const team = l => { const v = AR.view(l); return v.mine || v.t[0]; }, last = l => { const v = AR.view(l); return l.kind === "total" ? v.t.join(" @ ") : v.last.replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, ""); };
  const pic = l => { const v = AR.view(l), n = h("span", "du-pic" + (l.kind === "total" ? " is-two" : ""), l.kind === "prop" ? ART.jersey(v.mine, v.no, v.g) : l.kind === "total" ? [ART.mark(v.t[0], v.g), ART.mark(v.t[1], v.g, true)] : ART.mark(v.mine, v.g)); return AR.dye(n, team(l), v.g); };
  const what = l => l.kind === "spread" ? l.what : l.line + " " + AR.stat(l.what);
  function flag(d, x, role){ const s = role === "a" ? x.mine : other(x.mine), l = x.l, won = x.win === role, lost = x.win && x.win !== role, up = !x.win && x.st === "live" && (role === "a" ? x.p > .5 : x.p < .5); return h("span", "du-flag du-flag--" + role + (won ? " is-won" : lost ? " is-lost" : up ? " is-up" : ""), l ? AR.mark(l, s) : null, el("b", null, l ? short(l, s) : "")); }
  function row(d, x, o){
    o = o || {}; const l = x.l, c = d.calls[x.i], stolen = (d.to ? d.to.steal : S.steal) === x.i; if (!l) return h("div", "du-call is-out", h("span", "du-call__top", h("span", "du-call__m", h("span", "du-call__t", el("b", "du-call__n", x.st === "wait" ? "One sec" : "Gone"), el("small", null, x.why)))));
    const v = AR.view(l), lean = x.st === "out" || x.st === "push" ? "" : x.win ? " to-" + x.win : x.st === "live" && Math.abs(x.p - .5) > .03 ? " to-" + (x.p > .5 ? "a" : "b") : "", b = btn("", "du-call is-" + x.st + lean + (stolen ? " is-stolen" : "") + (o.steal ? " can" : ""), o.steal || (() => AR.peek(x.st === "push" ? Object.assign({}, l, {now:null, result:null}) : l, {}))); b.style.setProperty("--i", x.i); b.dataset.i = x.i; b.disabled = !!o.off;
    const m = h("span", "du-call__m", pic(l), h("span", "du-call__t", loud("du-call__n", last(l)), el("small", null, what(l)))); if (stolen) m.append(h("i", "du-stole", "Stolen"));
    b.append(h("span", "du-call__top", flag(d, x, "a"), m, flag(d, x, "b")));
    const g = l.kind === "spread" ? gap(l) : null, num = l.kind === "spread" ? (l.now ? l.now.text : "") : x.v === null || x.v === undefined ? "" : String(x.v), full = l.kind === "spread" ? (g === null ? 0 : Math.max(.04, Math.min(1, (g + 20) / 40))) : x.v ? Math.min(1, x.v / (c.n * 1.25)) : 0, mark = l.kind === "spread" ? Math.max(.1, Math.min(.95, (-c.n + 20) / 40)) : .8;
    if (!o.steal && (x.st === "live" || x.st === "done")){ const t = h("span", "du-bar", el("i", "du-bar__f"), el("i", "du-bar__k")); t.style.setProperty("--v", full); t.style.setProperty("--k", mark * 100 + "%"); b.append(h("span", "du-call__b" + (l.kind === "spread" ? " is-text" : ""), el("b", "n", num || "0"), t, el("small", null, x.st === "done" && x.sure ? "Final" : l.now ? EX.clock(l.now.clock) || "On" : "Just started"))); }
    else b.append(el("small", "du-call__s", x.st === "out" || x.st === "push" ? x.why + (x.st === "push" ? ". Counts for nobody." : ". Not in the fight.") : v.tag + (v.vs && l.kind !== "total" ? " " + v.vs : "") + " · " + v.at + (l.off === "out" ? ". May not play." : "")));
    if (l.was !== undefined && x.st !== "out") b.append(el("small", "du-call__s is-moved", "Locked at " + Math.abs(c.n) + ". The books say " + Math.abs(l.was) + " now."));
b.append(el("span", "sr", ". " + nameOf(d, "a") + ": " + short(l, x.mine) + ". " + nameOf(d, "b") + ": " + short(l, other(x.mine)) + "." + (x.win ? " " + nameOf(d, x.win) + " has it." : "") + (o.steal ? (stolen ? " Stolen. Tap to give it back" : " Tap to steal it") : ""))); return b;
  }
  const paper = (d, o) => { o = o || {}; const n = h("div", "du-paper" + (o.paid ? " is-paid" : ""), el("small", "du-paper__h", o.head || "The dare"), h("p", null, el("b", null, o.who || "The loser"), " " + stakeOf(d) + "."), h("span", "du-paper__f", h("span", null, el("i", null, d.from), el("small", null, "signed")), h("span", null, el("i", null, d.to ? d.to.name : "Sign here"), el("small", null, d.to ? "signed" : "not yet")))); if (o.paid) n.append(h("span", "du-paper__s", STK.stamp("Paid"))); return n; };

  /* ---------- the pages ---------- */
  function show(view, ...kids){ if (S.L && !/^(sent|poster|fight|load|stake|err)$/.test(view)) quit(); S.view = view; S.sig = ""; clearTimeout(S.timer); root.className = "is-" + view; AR.fill(root, ...kids); window.scrollTo(0, 0); }
  const none = (t, p, ...go) => h("section", "du-none", h("div", "du-none__a", STK.big("shrug", idOf("Jake", "b"))), AR.loud(el("h1", "du-h2"), t), el("p", "du-line", p), h("div", "du-none__go", ...go));
  const at = code => { try { history.replaceState(null, "", S.L && S.L.Y.live && code !== "" ? S.L.Y.url() : code ? "#d=" + code : code === "" ? location.pathname : location.href); } catch (_) {} };
  const start = () => { at(""); S.vs = ""; S.picks = []; S.stake = null; S.own = ""; home(); };
  const SAMPLE = {id:"sample", from:"Maya", to:{name:"Jake", steal:-1, at:0, out:0, tag:"none"}, stake:0, calls:[]};

  function home(){
    at(""); S.rec = S.d = null; if (S.vs) S.picks = []; S.vs = ""; const list = book(), go = AR.btnIco("bolt", "Call somebody out", "btn btn--loud btn--wide is-go", make); let go_ = go;
    const steps = h("ol", "du-steps", ...[["swap", "You make 5 calls"], ["send", "Your buddy gets the other side"], ["cup", "The loser does the dare"]].map(([k, t], i) => h("li", null, h("span", "du-steps__i", ico(k), el("b", null, String(i + 1))), el("span", null, t))));
    const plain = dry => { const n = root.querySelector(".du-post"); if (S.view !== "home" || !n) return; if (dry === true) go.replaceWith(go_ = early_("Call somebody out")); n.replaceWith(h("div", "du-post du-post--home", h("div", "du-post__t", el("h1", "du-h1", "1 on 1"), el("p", "du-line", "Five calls. Your buddy gets the other side.")), faces(SAMPLE, [h("span", "du-plate du-plate--a", "Maya"), h("span", "du-plate du-plate--b", "Jake")]), h("div", "du-post__go", go_, dry === true ? el("p", "du-soon", up_()) : null))); spar(); };
    show("home", h("section", "du-home", h("div", "du-post du-post--ring", h("div", "du-rg", h("div", "du-rg__t", el("h1", "du-h1", "1 on 1"), el("p", "du-line", "You call it. Your buddy gets the other side.")), side_("a"), side_("b")), h("div", "du-dk", el("span", "skel du-dk__s"))), h("div", "du-home__s" + (list.length ? " is-mine" : ""), steps, list.length ? mine(list) : null)));
    if (list.length) refresh(list); if (LIVE && list.length) look(list); ring(plain);
  }
  /* No line is open at night: when the next ones come up (from 10 am in New York on, like /slips), and a call out that goes to the buddy right now. How it went against Penny goes with it */
  const up_ = () => { const t = Date.parse(AR.nextDay()) + 6 * 36e5; return AR.rest() || "New lines come up " + AR.near(new Date(t - AR.now() > 864e5 ? t - 864e5 : t).toISOString(), true) + "."; };
  const early_ = word => { const dare = STAKES[Math.floor(Math.random() * 6)][1]; return AR.shareBtn(word, "btn btn--loud btn--wide is-go", {url:location.origin + "/duel", text:"You and me. Five calls, you get the other side. The loser " + dare + ".", poster:{over:"1 on 1", title:"You and me", sub:"Five calls. You get the other side.", sticker:STK.guy("smug", idOf("Maya", "a")), tone:"red"}}); };
  /* ---------- the start is the first call: one real line at a time on a big card with the man on it (deck.js). What you do not take is your buddy's, and you see him get it. Who that is, the dare and your name come after the five ---------- */
  let dk = null, got = null; const deck_ = () => window.DECK ? Promise.resolve() : got || (got = new Promise((ok, no) => { const c = el("link"), s = el("script"); let n = 0; c.rel = "stylesheet"; c.href = "/deck.css"; s.src = "/deck.js"; c.onload = s.onload = () => { if (++n === 2) ok(); }; c.onerror = s.onerror = () => { got = null; no(new Error("no deck")); }; document.head.append(c, s); }));
  const side_ = r => { const n = h("span", "du-rg__s du-rg__s--" + r, h("span", "du-rg__g", head(SAMPLE, r, r === "a" ? "smug" : "hope")), el("small", null, r === "a" ? "You" : "Buddy"), el("i", "du-rg__b")); n.setAttribute("aria-hidden", "true"); return n; };
  /* your word lands at your head, the other one at his. After a moment both are gone: the next card has another number */
  const told = (l, s) => ["a", "b"].forEach(r => { const n = root.querySelector(".du-rg__s--" + r); if (!n) return; const w = r === "a" ? s : other(s), b = n.querySelector(".du-rg__b"); b.replaceChildren(AR.mark(l, w), short(l, w), l.kind === "spread" ? "" : el("span", "du-rg__n", String(l.line))); clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove("is-on"), 1300); n.classList.remove("is-pop"); void n.offsetWidth; n.classList.add("is-on", "is-pop"); n.querySelector(".du-rg__g").replaceChildren(head(SAMPLE, r, r === "a" ? "happy" : ["smug", "hope", "mad", "panic", "sad"][S.picks.length % 5])); });
  /* stars first, everybody once before anybody comes twice, never one game two times in a row */
  function line_up(list){ const men = new Map(), turn = new Map(), out = [], L = list.slice().sort((a, b) => DECK.fame(b) - DECK.fame(a)); L.forEach(l => { const k = l.kind === "prop" ? l.who : l.game + l.kind, n = men.get(k) || 0; men.set(k, n + 1); turn.set(l, n); }); L.sort((a, b) => turn.get(a) - turn.get(b)); while (L.length){ const was = out[out.length - 1], i = was ? L.slice(0, 9).findIndex(l => l.game !== was.game) : 0; out.push(L.splice(Math.max(0, i), 1)[0]); } return out; }
  async function ring(plain){
    const my = S.turn = (S.turn || 0) + 1, here = () => S.view === "home" && S.turn === my; try { [S.all] = await Promise.all([ask(), deck_()]); } catch (_) { if (here()) plain(); return; } if (!here()) return;
    S.picks = S.picks.map(p => ({l:S.by.get(p.l.k), s:p.s})).filter(p => p.l && open_(p.l)); if (free().length < NEED) S.league = "all"; if (free().length < NEED){ plain(true); return; }
    const first = !AR.store.get("duel_swiped"), men = () => { const M = new Set(S.picks.filter(p => p.l.kind === "prop").map(p => p.l.who)); return new Set(S.all.filter(l => picked(l) || (l.kind === "prop" && M.has(l.who))).map(l => l.k)); }; AR.store.set("duel_swiped", 1);
    dk = DECK.make({lines:line_up(free()), sorted:true, key:l => l.k, need:NEED, own:true, word:"Send it", nudge:first, mine:() => S.picks.map(p => ({l:p.l.k, s:p.s})), taken:men, all:make, lock:stake,
      pick:(l, s) => { S.picks.push({l, s}); AR.buzz(12); told(l, s); dk.sync(undefined, l.id); }, drop:l => { S.picks = S.picks.filter(p => p.l.k !== l.k); AR.buzz(8); dk.sync(l.k); }, dice:() => { deal(); dk.sync(); },
      hand:box => { const p = box.querySelector(".dk__p b"), t = root.querySelector(".du-rg__t .du-line"); if (p) p.textContent = "Now find somebody who thinks the opposite."; if (t) t.textContent = "All five calls. Your buddy has the other side of each one."; } });
    root.querySelector(".du-dk").replaceChildren(dk); if (S.picks.length) told(S.picks[S.picks.length - 1].l, S.picks[S.picks.length - 1].s);
  }
  /* ---------- the start is a fight you can have right now: five numbers of this season. Over is the left one, under the right one, and Penny gets the side you leave. No list of players: the poster stays what it was ---------- */
  async function spar(){
    const f = root.querySelector(".du-post--home .du-face"), top = f && root.querySelector(".du-post--home .du-h1"), line = f && root.querySelector(".du-post--home .du-line"); if (!f) return; const here = () => S.view === "home" && f.isConnected, lg = S.league === "nfl" ? "nfl" : S.league === "nba" ? "nba" : AR.league(), calm = () => AR.CALM.matches, nap = ms => new Promise(z => setTimeout(z, ms)), one = l => l[Math.floor(Math.random() * l.length)];
    let rows = []; try { rows = (await AR.api("pool", {league:lg}, 9e5)).rows || []; } catch (_) { return; } if (!here()) return;
    const ASK = lg === "nba" ? [["pts", "points a game", 14], ["pts", "points a game", 20], ["reb", "rebounds a game", 7], ["ast", "assists a game", 6]] : [["passYds", "passing yards this season", 2000], ["passTD", "touchdown passes this season", 12], ["rushYds", "rushing yards this season", 600], ["recYds", "receiving yards this season", 600], ["rec", "catches this season", 55]], stars = rows.slice().sort((a, b) => (b.fame || 0) - (a.fame || 0)).slice(0, 110), used = new Set();
    const ask_ = () => { for (let i = 0; i < 40; i++){ const [k, what, min] = one(ASK), l = stars.filter(m => m.s && m.s[k] >= min && !used.has(m.id)); if (l.length < 3) continue; const m = one(l), v = m.s[k], up = Math.random() < .5, off = (lg === "nba" ? Math.max(1.6, v * (.09 + Math.random() * .13)) : v * (.08 + Math.random() * .17)) * (up ? -1 : 1), step = v > 300 ? 25 : 1, n = Math.max(0, Math.floor((v + off) / step) * step) + .5; if (Math.abs(n - v) < .4) continue; used.add(m.id); return {m, what, v, n}; } return null; };
    if (!ask_()) return; used.clear(); let wake = () => {}, first = true; const vs = f.querySelector(".du-vs"), lab = [f.querySelector(".du-plate--a"), f.querySelector(".du-plate--b")], pads = ["a", "b"].map((s, i) => { const b = btn(i ? "Under" : "Over", "du-plate du-plate--" + s + " du-pad", () => wake(s)); lab[i].replaceWith(b); return b; }), shirt = h("span", "du-try__j"), fuse = el("i", "du-try__f"), heads = {a:f.querySelector(".du-face__a"), b:f.querySelector(".du-face__b")}, mood = (s, m) => heads[s].replaceChildren(head(SAMPLE, s, m)); f.append(shirt); line.after(fuse); line.setAttribute("role", "status"); f.classList.add("is-try");
    ["a", "b"].forEach(s => { heads[s].onclick = () => wake(s); }); const arrows = e => { if (!f.isConnected) return removeEventListener("keydown", arrows); const s = {ArrowLeft:"a", ArrowRight:"b"}[e.key]; if (!s || S.view !== "home" || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "")) return; e.preventDefault(); wake(s); }; addEventListener("keydown", arrows); { const g = root.querySelector(".du-post--home .du-post__go"); if (g && !g.querySelector(".du-keys")) g.append(el("p", "du-keys", "Left arrow is over, right arrow is under.")); } const wait = ms => new Promise(z => { const t = ms ? setTimeout(() => wake(""), ms) : 0; wake = v => { clearTimeout(t); wake = () => {}; z(v); }; });
    while (here()){
      let me = 0, him = 0; used.clear();
      for (let r = 0; r < 5; r++){
        const q = ask_(); if (!q) return; const two = el("span", null, q.what); line.replaceChildren(el("b", null, q.m.name), " ", two); vs.textContent = q.n; shirt.replaceChildren(ART.jersey(q.m.t, q.m.num, lg)); pads.forEach((b, i) => { b.textContent = i ? "Under" : "Over"; b.disabled = false; b.classList.remove("is-me"); }); mood("a", "smug"); mood("b", "smug"); f.classList.remove("is-hit-a", "is-hit-b");
        const ms = first || calm() ? 0 : 7000; if (ms){ fuse.style.animationDuration = ms + "ms"; fuse.classList.add("is-run"); } let s = await wait(ms); fuse.classList.remove("is-run"); if (!here()) return; first = false; const right = q.v > q.n ? "a" : "b"; if (!s){ s = other(right); two.textContent = "Too slow. Penny picks."; }
        pads.forEach((b, i) => { const mine = (i ? "b" : "a") === s; b.textContent = mine ? "You" : "Penny"; b.disabled = true; b.classList.toggle("is-me", mine); }); snd("pop"); AR.buzz(12); const dec = q.v % 1 ? 1 : 0, steps = calm() ? 1 : 11;
        for (let k = 1; k <= steps; k++){ const e = 1 - Math.pow(1 - k / steps, 2.4); vs.textContent = (q.v * e).toFixed(dec); snd("tick", {pitch:.7 + k * .07, vol:.6}); await nap(calm() ? 0 : 40 + k * 9); if (!here()) return; } vs.textContent = AR.num ? AR.num(q.v) : String(q.v);
        const won = s === right; two.textContent = (right === "a" ? "Over " : "Under ") + q.n + ", " + (won ? "you had it." : "Penny had it."); if (won) me++; else him++; mood(right, "happy"); mood(other(right), "dead"); f.classList.add("is-hit-" + other(right)); top.textContent = me + " to " + him; snd(won ? "coin" : "boom", {vol:.8}); AR.buzz(won ? 25 : [30, 40, 30]); await nap(won ? 950 : 1050); if (!here()) return;
      }
      const w = me > him, dare = one(STAKES.filter(x => /winner/.test(x[1]))); top.textContent = w ? "You win" : "Penny wins"; line.textContent = me + " to " + him + ". The loser " + dare[1] + "."; vs.textContent = "VS"; shirt.replaceChildren(); snd(w ? "win" : "lose"); if (w) AR.confetti(130); mood("a", w ? "smug" : "sad"); mood("b", w ? "sad" : "smug"); f.classList.remove("is-hit-a", "is-hit-b"); const go = root.querySelector(".du-post__go .btn"); if (go) go.classList.add("is-wow");
      pads[0].textContent = "Again"; pads[1].textContent = "Penny"; pads[0].disabled = false; pads[0].classList.remove("is-me"); pads[1].classList.remove("is-me"); await wait(0); if (!here()) return; top.textContent = "0 to 0"; snd("pop");
    }
  }
  /* your duels: who is open, and the record against every buddy */
  function mine(list){
    const rows = [], done = new Map(); list.forEach(r => { const d = read(r.code); if (!d) return; const me = r.role === "w" ? "" : r.role; if (r.res && d.to && me){ const k = nameOf(d, foe(me)), t = done.get(k) || {k, w:0, l:0, e:0, r, d, me}; if (r.res.win === me) t.w++; else if (r.res.win) t.l++; else t.e++; done.set(k, t); } if (!r.res || (me && r.res.win && r.res.win !== me && !r.paid)) rows.push([r, d, me]); });
    const one = ([r, d, me]) => { const him = me ? nameOf(d, foe(me)) : d.from + " and " + (d.to ? d.to.name : ""), b = btn("", "du-mine__r", () => open(d, r)), s = r.res ? null : score(d), owe = r.res ? "You still owe. Pay up." : ""; b.append(h("span", "du-mine__f", d.to ? head(d, me === "b" ? "a" : "b", r.res ? "smug" : "hope") : STK.guy("sleep", "x")), h("span", "du-mine__t", el("b", null, d.to ? him : "No answer yet"), el("small", null, owe || (!d.to ? (LIVE && ROOM.has("duel", d.id) ? "Waiting for a yes" : "Send the link again") : s && s.begun ? "It is on right now" : "Waiting for the games"))), d.to && s && s.begun ? h("b", "n du-mine__n", (me === "b" ? s.b + " : " + s.a : s.a + " : " + s.b)) : ico("next")); return b; };
    const recs = [...done.values()].sort((a, b) => b.w + b.l - a.w - a.l).slice(0, 6);
    return h("section", "du-mine", el("h2", null, "Your duels"), rows.length ? h("div", "du-mine__l", ...rows.slice(0, 6).map(one)) : null, recs.length ? h("div", "du-recs", ...recs.map(t => { const b = btn("", "du-rec", () => open(t.d, t.r)); b.append(h("span", "du-mine__f", head(t.d, foe(t.me), t.w > t.l ? "sad" : t.w < t.l ? "happy" : "hope")), h("span", null, "You ", el("b", "n", String(t.w)), ", " + t.k + " ", el("b", "n", String(t.l)), t.e ? h("small", null, AR.plural(t.e, "tie")) : null)); return b; })) : null);
  }
  async function refresh(list){ const b = [...new Set(list.filter(r => !r.res).map(r => read(r.code)).filter(d => d && d.to).flatMap(d => d.calls.map(c => c.b)))].slice(0, 12); if (!b.length) return; try { await ask(b); } catch (_) { return; } if (S.view !== "home") return; list.forEach(r => { const d = read(r.code); if (!d || !d.to || r.res) return; const s = score(d); if (s.over) patch(r, {res:{a:s.a, b:s.b, win:s.win}}); }); const n = root.querySelector(".du-mine"); if (n) n.replaceWith(mine(book())); }

  /* ---------- make it: five cards, then the stake and a name ---------- */
  const open_ = l => !AR.shut_(l), free = () => (S.all || []).filter(l => open_(l) && (S.league === "all" || l.league === S.league)), picked = l => { const p = S.picks.find(x => x.l.k === l.k); return p ? p.s : null; };
  async function make(){
    const my = S.turn = (S.turn || 0) + 1, here = () => S.view === "make" && S.turn === my;      /* three fast taps start this three times: only the last one goes on */
    show("make", h("div", "du-make__h", h("div", null, el("h1", "du-h2", S.vs ? "Five for " + S.vs : "Make five calls"), el("p", "du-line", "Tap over or under. Your buddy gets the other side.")), h("div", "du-make__f", el("span", "skel du-skel--seg"))), h("div", "duo du-duo", h("div", null, h("div", "kgrid", ...Array.from({length:6}, () => el("span", "skel du-skel--card")))), h("div", "kbar du-tray", el("span", "skel du-skel--tray"))));
    try { S.all = await ask(); } catch (e) { if (!here()) return; AR.fill(root, none("The lines did not load", EX.why(e), btn("Try again", "btn is-go", make))); return; } if (!here()) return;
    S.picks = S.picks.map(p => ({l:S.by.get(p.l.k), s:p.s})).filter(p => p.l && open_(p.l)); const few = S.league === "all" ? NEED : free().length, dry = few < NEED ? S.league : ""; if (dry) S.league = "all"; if (free().length < NEED){ AR.fill(root, none("The lines are asleep", up_() + " Call him out now, or warm up on Penny.", early_("Call somebody out"), btn("Fight Penny", "btn btn--ghost", start))); return; }
    const both = new Set(S.all.filter(open_).map(l => l.league)).size > 1; if (both){ const seg = AR.leagues(S.league, k => { S.league = k; S.more = 0; cards(); }, [["all", "All"]]); seg.prepend(seg.lastChild); root.querySelector(".du-make__f").replaceChildren(seg); } else root.querySelector(".du-make__f").remove();
    if (dry) root.querySelector(".du-make__h .du-line").textContent = (few ? "Only " + AR.plural(few, dry.toUpperCase() + " line") + " left, so here is everything." : "No " + dry.toUpperCase() + " lines left right now, so this is " + (dry === "nba" ? "football" : "basketball") + ".") + " Your buddy gets the other side.";
    cards(); tray();
  }
  const FAME = l => (l.kind === "prop" ? 0 : 1);
  function cards(){
    if (S.view === "home") return; const list = free().sort((a, b) => a.at - b.at || FAME(a) - FAME(b)), g = root.querySelector(".kgrid"), n = LAP.matches ? 24 : 16; S.show = n + S.more; g.replaceChildren(...list.slice(0, S.show).map((l, i) => card(l, i))); const was = root.querySelector(".du-more"); if (was) was.remove();
    if (list.length > S.show) g.after(h("div", "du-more", btn("More lines", "btn btn--ghost", () => { S.more += n; cards(); }))); g.classList.toggle("is-full", S.picks.length >= NEED);
  }
  const card = (l, i) => { const c = AR.card(l, {key:l.k, side:picked(l), i:i || 0, pick, sideOf:() => picked(l)}); if (l.kind !== "prop"){ const v = AR.view(l), t = v.mine ? v.t.indexOf(v.mine) : -1; c.querySelector(".kc__vs").textContent = (t < 0 ? "" : t ? "vs " + v.t[0] + " · " : "@ " + v.t[1] + " · ") + v.at; } return c; };
  function redraw(l){ root.querySelectorAll('.kgrid .kc[data-l="' + l.k + '"]').forEach(c => { const f = c.contains(document.activeElement) ? document.activeElement.dataset.s : "", n = card(l); if (picked(l)) n.classList.add("is-new"); c.replaceWith(n); if (f){ const b = n.querySelector('[data-s="' + f + '"]'); if (b) b.focus({preventScroll:true}); } }); const g = root.querySelector(".kgrid"); if (g) g.classList.toggle("is-full", S.picks.length >= NEED); }
  function pick(l, s, from){
    const i = S.picks.findIndex(p => p.l.k === l.k), src = from ? from.querySelector(".pic .art") : null; let old = null;
    if (i >= 0 && S.picks[i].s === s){ off(l); return; } if (i < 0 && !open_(l)){ AR.toast("That game has started. Pick another one."); return; }
    if (i >= 0) S.picks[i].s = s; else { const t = l.kind === "prop" ? S.picks.findIndex(p => p.l.kind === "prop" && p.l.who === l.who) : -1; if (t >= 0){ old = S.picks[t].l; S.picks[t] = {l, s}; AR.toast("One call a player. " + last(l) + " is on " + AR.stat(l.what) + " now."); } else if (S.picks.length >= NEED){ AR.toast("Five is the fight. Take one off first."); AR.buzz([20, 40, 20]); return; } else S.picks.push({l, s}); }
    AR.buzz(12); S.fresh = l; tray(); if (old) redraw(old); redraw(l); if (i < 0 && !old && src) AR.fly(src, root.querySelector('.kslot[data-l="' + l.k + '"]'));
  }
  function off(l){ S.picks = S.picks.filter(p => p.l.k !== l.k); S.fresh = null; AR.buzz(8); tray(); redraw(l); }
  /* fills the empty seats: close lines, different men, more than one game where there is one */
  function deal(){
    const was = S.picks.slice(), full = was.length >= NEED; if (full) S.picks = []; const men = new Set(S.picks.map(p => p.l.who)), games = new Map(), pool = AR.shuffle(free()).sort((a, b) => FAME(a) - FAME(b)); S.picks.forEach(p => games.set(p.l.game, (games.get(p.l.game) || 0) + 1));
    for (let most = 1; most <= NEED && S.picks.length < NEED; most++) for (const l of pool){ if (S.picks.length >= NEED) break; if (men.has(l.who) || (games.get(l.game) || 0) >= most) continue; men.add(l.who); games.set(l.game, (games.get(l.game) || 0) + 1); S.picks.push({l, s:Math.random() < .5 ? "a" : "b"}); }
    S.fresh = null; snd("flip"); AR.buzz([10, 30, 10]); tray(true); cards();
  }
  function tray(all){
    const box = root.querySelector(".du-tray"); if (!box) return; const n = S.picks.length, ready = n === NEED, word = ready ? "Pick the dare" : n ? "Pick " + (NEED - n) + " more" : "Deal me five", again = n ? AR.btnIco("dice", ready ? "New five" : "Deal the rest", "btn btn--ghost btn--small du-deal", deal) : null;
    AR.tray(box, {picks:S.picks.map(p => ({l:p.l, s:p.s, key:p.l.k})), need:NEED, max:NEED, title:"Your five", word, ready:ready || !n, go:ready ? stake : deal, drop:off, id:"du-go", fresh:S.fresh, extra:again}); if (!n){ const b = $("du-go"); b.prepend(ico("dice")); } box.classList.toggle("is-deal", !!all); document.body.classList.add("has-tray");
  }

  function stake(){
    if (S.picks.length !== NEED) return; const late = S.picks.filter(p => !open_(p.l)); if (late.length){ AR.toast("A game just started. Pick a new one."); S.picks = S.picks.filter(p => open_(p.l)); make(); return; }
    const words = h("p", "du-say"), grid = h("div", "du-stakes"), mine = AR.field("Or your own words", {type:"text", maxlength:"90", placeholder:"does the dishes for a week", id:"du-own", autocomplete:"off", enterkeyhint:"done"}), left = el("small", "du-count", "60"), note = AR.status(), who = AR.field("Your first name", {type:"text", maxlength:"30", autocomplete:"given-name", placeholder:"Maya", id:"du-name", enterkeyhint:"done"}), send = AR.btnIco("send", "Send the challenge", "btn btn--loud btn--wide is-go", () => ship(who, note)); who.i.value = name_(AR.store.get("ko_name") || ""); mine.i.value = S.own; mine.f.append(left);
    const put = (k, quiet) => { S.stake = k; [...grid.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === k))); const t = typeof k === "number" ? STAKES[k][1] : k; words.replaceChildren(el("span", null, "The loser"), el("b", null, t ? t + "." : "does what?")); words.classList.toggle("is-set", !!t); ahead(name_(who.i.value)); if (typeof k === "number" && !quiet){ mine.i.value = S.own = ""; left.textContent = "60"; note.say(""); AR.buzz(8); } };
    STAKES.forEach(([t, w], i) => { const b = btn("", "du-stake", () => { put(i); }); b.append(FACE[i](), h("span", null, el("b", null, t), el("small", null, w))); grid.append(b); });
    const check = () => { const raw = mine.i.value, t = stake_(raw); S.own = raw; left.textContent = String(Math.max(0, 60 - signs(tidy(raw, NOTS)).length)); if (MONEY.test(raw)){ note.say(["Put the wallet away. Here the loser does a dare.", "No money in this ring. Think smaller. And funnier.", "Nice try, Wall Street. Shame only."][raw.length % 3], true); put("", true); return; } if (DRINK.test(raw)){ note.say("No drinks in the ring. Pick something the chat can laugh at.", true); put("", true); return; } note.say(""); put(t, true); };
    mine.i.addEventListener("input", check); who.i.addEventListener("input", () => ahead(name_(who.i.value)));
    const spin = AR.btnIco("dice", "Spin for it", "btn btn--small", () => { if (S.spin) return; S.spin = true; const end = Math.floor(Math.random() * STAKES.length); let k = 0, n = AR.CALM.matches ? 0 : 14; const go = () => { if (S.view !== "stake"){ S.spin = false; return; } if (n-- > 0){ put((end + n + 1) % STAKES.length); snd("tick"); setTimeout(go, 50 + k++ * 14); } else { put(end); S.spin = false; snd("stamp"); const b = grid.children[end]; b.classList.add("is-hit"); setTimeout(() => b.classList.remove("is-hit"), 600); if (b.scrollIntoViewIfNeeded) b.scrollIntoViewIfNeeded(); } }; go(); });
    const five = h("div", "du-five", ...S.picks.map(p => h("span", "du-five__s", pic(p.l), h("small", null, AR.mark(p.l, p.s), el("b", null, last(p.l)))))), back = AR.btnIco("back", "The five", "linkbtn du-back", () => { S.view = "make"; make(); });
    show("stake", h("section", "du-st", h("div", "du-st__h", el("h1", "du-h2", "What does the loser do?"), back), words, h("div", "du-st__g", h("div", null, h("div", "hd du-st__hd", el("h2", null, "Tap one"), spin), grid), h("div", "du-st__s", h("div", "pan du-st__p", mine.f, who.f, note, five, send, el("p", "form__fine", LIVE ? "Free and just for fun. Only people with the link can see it." : "Free and just for fun. The link is the whole duel, nobody else sees it."))))));
    put(S.stake === null ? 0 : S.stake, true); if (S.own) check(); if (LIVE){ S.mk = S.mk || mix(6); line(mk(who.i.value), null, {make:true}); S.L.Y.push(); }
  }
  const mk = n => ({id:S.mk, from:name_(n) || "A friend", stake:typeof S.stake === "number" || S.stake ? S.stake : 0, calls:S.picks.map(p => ({b:p.l.bd, l:p.l.id, s:p.s, n:p.l.line}))});
  const look_ = d => JSON.stringify([d.from, d.stake, d.calls]), draft = n => ({id:"draft1", from:n, stake:S.stake, calls:S.picks.map(p => ({b:p.l.bd, l:p.l.id, s:p.s, n:p.l.line}))});
  function ahead(n){ clearTimeout(S.wait); S.wait = setTimeout(() => { if (S.view !== "stake") return; if (S.L && S.L.make){ S.L.d = mk(n); S.L.Y.push(); } if (!n || (typeof S.stake !== "number" && !S.stake)) return; const d = draft(n), k = look_(d); if (S.pre && S.pre.k === k) return; draw(d, "call").then(file => { S.pre = {k, file}; }).catch(() => {}); }, 450); }
  async function ship(who, note){
    const n = name_(who.i.value); if (typeof S.stake !== "number" && !S.stake){ note.say("The loser has to do something. Tap one.", true); return; } if (!n){ note.say("Your buddy has to know who is calling. Add a name.", true); who.i.focus(); return; }
    if (S.picks.some(p => !open_(p.l))){ AR.toast("A game just started. Pick a new one."); S.picks = S.picks.filter(p => open_(p.l)); make(); return; } if (!AR.store.get("ko_name")) AR.store.set("ko_name", n);
    const L = S.L && S.L.make ? S.L : null, d = {id:L ? S.mk : mix(6), from:n, stake:S.stake, calls:S.picks.map(p => ({b:p.l.bd, l:p.l.id, s:p.s, n:p.l.line}))}, rec = {k:d.id, code:pack(d), role:"a", at:Date.now()}; if (L){ const w = firm(L.d); if (w !== firm(d)) rec.was = [w]; L.make = false; L.d = d; L.rec = rec; L.Y.push(); } S.mk = ""; keep(rec); at(rec.code); S.steal = -1; S.d = d; S.rec = rec; const f = S.pre && S.pre.k === look_(d) ? S.pre.file : null, q = share(d, "call", null, f); sent(d, rec, true, f); q(); snd("fly");
  }
  /* what goes into the chat. The picture is drawn ahead of time, so the phone's sheet opens on the tap itself */
  const TEXT = {call:d => d.from + " calls you out. Five calls. The loser " + stakeOf(d) + ".", on:d => "It's on, " + d.from + ". " + (d.to.steal >= 0 ? "I stole one of your calls. " : "") + "Open this so we both see the same fight.", fight:d => d.from + " against " + d.to.name + ". Five calls, 1 on 1.", end:(d, s) => s.win ? nameOf(d, s.win) + " beat " + nameOf(d, foe(s.win)) + " " + Math.max(s.a, s.b) + " to " + Math.min(s.a, s.b) + ". " + nameOf(d, foe(s.win)) + " " + stakeOf(d) + "." : "A tie. Nobody does the thing. Run it back."};
  function share(d, kind, s, ready){ let file = ready || null; if (!file) draw(d, kind, s).then(f => { file = f; }).catch(() => {}); return async () => { const text = TEXT[kind](d, s), u = url(d); try { if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text:text + "\n" + u}); return "shared"; } } catch (e) { if (e && e.name === "AbortError") return "no"; }
    try { if (navigator.share){ await navigator.share({text, url:u}); return "shared"; } } catch (e) { if (e && e.name === "AbortError") return "no"; } return copy(text + "\n" + u); }; }
  /* no share sheet: the clipboard. No clipboard either: the link itself, ready to be copied by hand */
  async function copy(t){ try { await navigator.clipboard.writeText(t); AR.toast("Copied. Paste it to your buddy."); return "copied"; } catch (_) { const f = AR.field("Copy this and send it", {type:"text", readonly:"", id:"du-link"}); f.i.value = t.replace("\n", " "); f.i.addEventListener("focus", () => f.i.select()); AR.sheet("Copy it by hand", f.f); f.i.focus(); f.i.select(); return "hand"; } }

  /* too many games have started: nobody can say yes to this one any more */
  const gone = d => d.calls.every(c => lineOf(c)) && NEED - d.calls.filter(c => begun(lineOf(c))).length < LEAST;
  function sent(d, rec, fresh, f0){
    line(d, rec); if (S.L && S.L.d.to){ S.view = "sent"; arrive(S.L.d); return; } S.d = d; S.rec = rec; S.steal = -1; const q = share(d, "call", null, f0), late = S.late = !fresh && gone(d);
    const f = h("div", "du-face", h("span", "du-face__a", head(d, "a")), h("span", "du-face__b du-face__no", STK.guy("sleep", idOf("Jake", "b"))), h("b", "du-vs", "VS"), h("span", "du-plate du-plate--a", d.from), h("span", "du-plate du-plate--b", "???"));
    show("sent", h("section", "du-sent", h("div", "du-post", h("div", "du-post__t", el("h1", "du-h2", fresh ? "The glove is thrown" : late ? "Nobody showed up" : "No answer yet"), el("p", "du-line", late ? "The games have started, so it is too late to say yes. Did your buddy answer in time? Then open the link that came back." : S.L ? "Your buddy taps It's on, and the fight starts right here by itself." : "Your buddy taps It's on and sends the link back. Open it and the fight starts here."), late ? null : chip({live:"Waiting for a yes", saving:"Waiting for a yes"})), f, late ? h("div", "du-post__go", AR.btnIco("bolt", "Call somebody else out", "btn btn--loud btn--wide is-go", start)) : h("div", "du-post__go", AR.btnIco("send", "Send it again", "btn btn--loud btn--wide is-go", q), h("div", "du-two", S.L ? AR.btnIco("games", "Show a code", "btn btn--ghost btn--small", () => linked(d) ? code_(d) : copy(url(d))) : AR.btnIco("copy", "Copy the link", "btn btn--ghost btn--small", () => copy(url(d))), AR.btnIco("bolt", "New duel", "btn btn--ghost btn--small", start)))), h("div", "du-side", paper(d), h("div", "du-list", ...d.calls.map((_, i) => row(d, judge(d, i)))))));
    if (!S.board.size || d.calls.some(c => !lineOf(c))) ask([...new Set(d.calls.map(c => c.b))]).then(() => { if (S.view === "sent" && S.d === d){ if (!late && !fresh && gone(d)) return sent(d, rec, false, f0); const n = root.querySelector(".du-list"); if (n) n.replaceChildren(...d.calls.map((_, i) => row(d, judge(d, i)))); } }).catch(() => {});
  }

  /* ---------- the buddy opens it ---------- */
  const boardsOf = d => [...new Set(d.calls.map(c => c.b))];
  const wait = () => show("load", h("section", "du-post du-post--wait", h("div", "du-post__t", el("h1", "du-h2", "Somebody wants a word"), el("p", "du-line", "Getting the ring ready.")), h("div", "du-face du-face--wait"), el("span", "skel du-skel")));
  async function poster(d){
    line(d, null); S.d = d; S.rec = null; S.steal = -1; wait(); try { await ask(boardsOf(d)); } catch (e) { show("err", none("The ring lights are out", e.message, btn("Try again", "btn is-go", () => poster(d)))); return; } if (S.d !== d) return;
    const late = d.calls.map((c, i) => begun(lineOf(c)) ? i : -1).filter(i => i >= 0), left = NEED - late.length; if (left < LEAST){ offed(d, late.length); return; }
    const who = AR.field("Your first name", {type:"text", maxlength:"30", autocomplete:"given-name", placeholder:"Jake", id:"du-name", enterkeyhint:"done"}), note = AR.status(), go = AR.btnIco("bolt", "It's on", "btn btn--loud btn--wide is-go", () => accept(d, who, note)), list = h("div", "du-list du-list--steal"), tip = h("p", "du-tip"); who.i.value = name_(AR.store.get("ko_name") || "");
    const fill = hot => { list.replaceChildren(...d.calls.map((_, i) => { const x = judge(d, i), out = late.includes(i); if (out) Object.assign(x, {st:"out", why:x.l ? "Started already" : "That line is gone", win:null}); return row(d, x, out ? {off:true} : {steal:() => { S.steal = S.steal === i ? -1 : i; AR.buzz(16); snd(S.steal === i ? "rip" : "tap"); fill(i); say(S.steal === i ? "Stolen." : "Given back."); }}); })); if (hot !== undefined){ const n = list.children[hot]; n.classList.add("is-swap"); n.focus({preventScroll:true}); }
      const st = S.steal >= 0 ? lineOf(d.calls[S.steal]) : null; tip.replaceChildren(ico(st ? "check" : "swap"), st ? h("span", null, el("b", null, "Stolen. "), "You take " + AR.say(st, d.calls[S.steal].s) + ". " + d.from + " gets stuck with the other side.") : h("span", null, el("b", null, "Steal one. "), "Tap a call and it flips. You get one.")); tip.classList.toggle("is-on", !!st); };
    const ex = lineOf(d.calls.find((_, i) => !late.includes(i))), exS = d.calls.find((_, i) => !late.includes(i)).s; fill();
    show("poster", h("section", "du-chal", h("div", "du-post du-post--full", h("div", "du-post__t", h("h1", "du-h1 du-h1--name", loud("du-who", d.from), el("span", null, "calls you out.")), el("p", "du-line", d.from + " says " + short(ex, exS).toLowerCase() + ". You get " + short(ex, other(exS)).toLowerCase() + ". All five times.")), faces(d, [h("span", "du-plate du-plate--a", d.from), h("span", "du-plate du-plate--b", "You")])), h("div", "du-in", who.f, note), h("div", "du-side", late.length ? h("p", "du-tip is-late", ico("clock"), h("span", null, AR.plural(late.length, "game") + " already started. " + left + " calls are left, that is still a fight.")) : null, tip, h("div", "du-names", el("span", null, d.from), el("span", null, "You")), list, paper(d)), h("div", "du-bell", chip(QUIET), go)));
    const again = setInterval(() => { if (S.view !== "poster" || S.d !== d){ clearInterval(again); return; } if (document.hidden) return; if (d.calls.filter(c => begun(lineOf(c))).length !== late.length){ clearInterval(again); poster(d); } }, 5000);
  }
  function offed(d, n){ show("off", none("This duel is off", n >= NEED ? "All five games started before you got here. Nobody's fault. Okay, a little bit yours." : AR.plural(n, "game") + " started before you got here, and " + (NEED - n) + " calls are not a fight. Call " + d.from + " out yourself.", AR.btnIco("bolt", "Call back", "btn btn--loud is-go", () => { S.stake = d.stake; S.own = typeof d.stake === "string" ? d.stake : ""; S.picks = []; S.vs = d.from; at(""); make().then(() => { if (S.view === "make" && root.querySelector(".kgrid .kc")) deal(); }); }))); }
  async function accept(d, who, note){
    const n = name_(who.i.value); if (!n){ note.say("Sign it with your name first.", true); who.i.focus(); if (who.i.scrollIntoView) who.i.scrollIntoView({block:"center"}); return; } if (S.busy) return; if (!AR.store.get("ko_name")) AR.store.set("ko_name", n);
    let out = 0; d.calls.forEach((c, i) => { if (begun(lineOf(c))) out |= 1 << i; }); if (NEED - d.calls.filter((_, i) => out >> i & 1).length < LEAST){ offed(d, d.calls.filter((_, i) => out >> i & 1).length); return; }
    const x = Object.assign({}, d, {to:{name:n === d.from ? cut(n, 13) + "2" : n, steal:out >> Math.max(0, S.steal) & 1 ? -1 : S.steal, at:Math.floor(AR.now() / 1000), out, tag:mix(4)}}), rec = {k:key(x), code:pack(x), role:"b", at:Date.now(), sent:false}, L = S.L; if (L){ if (L.d.to) return slow(L.d); L.d = x; L.rec = rec; if (L.via) rec.live = true; L.Y.push(); } keep(rec); at(rec.code); S.busy = true; await bell(x); S.busy = false; if (L && L.d.to && key(L.d) !== key(x)) return slow(L.d); fight(x, rec);
  }
  const bell = (d, mine) => { snd("horn"); const a = head(d, "a", "smug"), b = head(d, "b", "smug"); return AR.boom({title:"It's on", text:mine && d.to.steal >= 0 ? d.to.name + " is in, and stole one of your calls." : d.from + " against " + d.to.name + ". Five calls. One dare.", art:[h("span", "du-boom", h("span", null, a), h("span", null, b))], confetti:0, ms:2100}); };

  /* ---------- the fight: a tug of war over the exile pit ---------- */
  function fight(d, rec){
    line(d, rec); if (rec.paid) d.paid = true; S.d = d; S.rec = rec; S.steal = -1;
    const man = r => h("span", "du-side" + r, h("span", "du-body", neck(h("span", "du-head")), puller(r))), a = man("a"), b = man("b"), ring = h("div", "du-ring", el("i", "du-ring__l"), glow("a"), glow("b"), h("div", "du-pit", el("b", null, "Exile")), h("div", "du-tug", el("i", "du-rope"), el("i", "du-knot"), a, b)); ring.setAttribute("role", "img"); a.className = "du-man-a"; b.className = "du-man-b"; S.ring = ring; S.men = {a, b}; if (window.IntersectionObserver) new IntersectionObserver(e => ring.classList.toggle("is-off", !e[e.length - 1].isIntersecting)).observe(ring); S.mood = {};
    const parts = S.parts = {head:h("div", "du-score"), word:h("div", "du-word"), top:h("div", "du-top"), act:h("div", "du-act"), l:h("div", "du-col du-col--l"), r:h("div", "du-col du-col--r"), need:h("div", "du-needs"), stk:h("div")};
    show("fight", h("section", "du-fight", el("h1", "sr", nameOf(d, "a") + " against " + nameOf(d, "b")), h("div", "du-mid", parts.top, h("div", "du-stage", parts.head, ring, parts.word), parts.stk), parts.l, h("div", "du-colr", parts.r, parts.need), parts.act)); paint(); poll(true);
  }
  const has = d => boardsOf(d).some(b => S.board.has(b));
  async function poll(now){
    clearTimeout(S.timer); const d = S.d; if (S.view !== "fight") return; if (now || !document.hidden){ try { await ask(boardsOf(d)); S.err = ""; } catch (e) { S.err = e.message; } if (S.view !== "fight" || S.d !== d) return; paint(); }
    const s = score(d), next = Math.min(...s.c.filter(x => x.st === "pre" && x.l).map(x => Date.parse(x.l.starts) - AR.now()), Infinity); if (s.over && !s.open) return; S.timer = setTimeout(poll, s.live || S.err ? 20e3 : Math.max(20e3, Math.min(5 * MIN, next > 0 ? next + 3e3 : 20e3)));
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) return; if (S.view === "fight") poll(true); else if (S.view === "sent" && !S.late && S.d && gone(S.d)) sent(S.d, S.rec); });

  const mood = (r, s) => { const k = r === "a" ? s.pull : -s.pull; return !s.begun ? "smug" : k > .45 ? "happy" : k > .08 ? "smug" : k > -.08 ? "hope" : k > -.6 ? "panic" : "sad"; };
  function paint(){
    const d = S.d, rec = S.rec, s = score(d), P = S.parts, me = rec.role === "w" ? "" : rec.role, you = r => r === me ? "You" : nameOf(d, r), sig = JSON.stringify([s.c.map(x => [x.st, x.win, x.v, x.p, x.l && x.l.now && x.l.now.clock, x.sure]), rec, S.err, has(d)]); if (sig === S.sig) return; S.sig = sig;
    if (s.over && !rec.res){ patch(rec, {res:{a:s.a, b:s.b, win:s.win}}); S.party = true; } const was = S.was && S.was.k === rec.k ? S.was : null; S.was = {k:rec.k, a:s.a, b:s.b};
    const plate = r => h("span", "du-score__" + r + (r === me ? " is-me" : ""), h("span", "du-score__n", loud("", nameOf(d, r)), r === me ? el("small", null, "You") : null), el("b", "n", String(s[r])));
    const first = s.c.filter(x => x.st === "pre" && x.l).sort((x, y) => Date.parse(x.l.starts) - Date.parse(y.l.starts))[0], mid = s.over ? AR.tag("Final") : s.live ? AR.tag([el("i", "livedot"), "Live"]) : first ? h("span", "du-until", el("small", null, s.begun ? "Next one in" : "Starts in"), AR.count(el("b", "n"), first.l.starts, () => poll(true))) : AR.tag("Soon");
    P.head.replaceChildren(plate("a"), h("span", "du-score__m", mid), plate("b")); if (was) ["a", "b"].forEach(r => { if (s[r] > was[r]){ const n = P.head.querySelector(".du-score__" + r + " .n"); n.classList.add("is-pop"); snd("coin"); } });
    const k = Math.sign(s.pull) * Math.pow(Math.abs(s.pull), .75); S.ring.style.setProperty("--k", (-k).toFixed(3)); S.ring.classList.toggle("is-live", s.live && !s.over); S.ring.classList.toggle("is-over", !!s.over && !!s.win); S.ring.dataset.win = s.win || "";
    ["a", "b"].forEach(r => { const m = s.over ? (s.win === r ? "happy" : s.win ? "dead" : "sad") : mood(r, s); if (S.mood[r] !== m){ S.mood[r] = m; S.men[r].querySelector(".du-head").replaceChildren(STK.head ? STK.head(m, who_(d, r), null, true) : head(d, r, m)); } S.men[r].style.setProperty("--lean", ((r === "a" ? 1 : -1) * -k * 9).toFixed(1) + "deg"); });
    const lead = s.pull > .06 ? "a" : s.pull < -.06 ? "b" : "", line = !has(d) ? (S.err ? S.err : "Getting the numbers") : s.over ? "" : !s.begun ? (first ? "Both sides grab the rope. First game " + AR.when(first.l.starts) + "." : "Waiting for the first game.") : lead ? you(lead) + (lead === me ? " are" : " is") + " pulling" + (Math.abs(s.pull) > .5 ? " hard" : "") + ". " + (lead === me ? nameOf(d, foe(me)) + " smells the pit." : me ? "Dig in." : nameOf(d, foe(lead)) + " is sliding.") : "Dead even. Nobody blinks.";
    P.word.textContent = line; P.word.hidden = !line; S.ring.setAttribute("aria-label", nameOf(d, "a") + " " + s.a + ", " + nameOf(d, "b") + " " + s.b + ". " + (line || "The duel is over.")); if (line !== S.last){ S.last = line; say(line); }
    const rows = s.c.map(x => row(d, x)); P.l.replaceChildren(h("div", "du-names", el("span", null, you("a")), el("span", null, you("b"))), ...rows.slice(0, 3)); P.r.replaceChildren(h("div", "du-names du-names--lap", el("span", null, you("a")), el("span", null, you("b"))), ...rows.slice(3));
    AR.fill(P.need, s.over || !has(d) ? null : [needs(d, s, "a", me), needs(d, s, "b", me)]); top(d, rec, s, me); P.act.parentNode.classList.toggle("is-end", !!s.over); const h1 = P.act.parentNode.querySelector("h1.sr"); if (h1) h1.hidden = !!s.over;
    if (S.party && s.over){ S.party = false; const w = s.win; setTimeout(() => { if (S.view !== "fight" || S.d !== d) return; if (w){ snd(w === me || !me ? "win" : "lose"); AR.boom({title:w === me ? "You win" : nameOf(d, w) + " wins", text:nameOf(d, foe(w)) + " " + stakeOf(d) + ".", art:[STK.big("cheer", who_(d, w))], confetti:w === me ? 170 : 0, ms:2600}); } }, 350); }
  }
  /* "What Maya needs": how many of the calls that are still open, and what has to happen in the two best ones */
  const unit = (l, n) => { const t = AR.stat(l.what); return n === 1 ? t.replace(/ches$/, "ch").replace(/s$/, "") : t; };
  function needs(d, s, r, me){
    const mineN = r === "a" ? s.a : s.b, his = r === "a" ? s.b : s.a, open = s.c.filter(x => x.st === "pre" || x.st === "live"), k = Math.max(0, Math.floor((open.length + his - mineN) / 2) + 1), chance = x => r === "a" ? x.p : 1 - x.p, who = nameOf(d, r);
    const best = open.slice().sort((x, y) => (x.st === "live" ? 0 : 1) - (y.st === "live" ? 0 : 1) || chance(y) - chance(x)).slice(0, 2).map(x => { const l = x.l, side = r === "a" ? x.mine : other(x.mine), c = d.calls[x.i], v = x.v || 0; let t; if (l.kind === "spread") t = side === "a" ? l.who + " to " + l.what : l.who + " not to " + l.what; else if (side === "a"){ const m = Math.floor(c.n - v) + 1; t = last(l) + ": " + (v ? m + " more " : m + " ") + unit(l, m); } else { const m = Math.ceil(c.n - v) - 1; t = last(l) + ": " + (v && !m ? "not one more " + unit(l, 1) : v ? "no more than " + m + " more " + unit(l, m) : m + " " + unit(l, m) + " at most"); } return el("li", null, t); });
    return h("section", "du-need du-need--" + r, h("h3", null, "What " + (r === me ? "you need" : who + " needs")), el("p", null, k > open.length ? (mineN + open.length === his ? "Only a tie is left. Win " + (open.length === 1 ? "the last one." : "all " + open.length + ".") : "A miracle. This one is gone.") : k === open.length && open.length > 1 ? "All " + k + " that are left." : open.length === 1 ? "The last one." : k + " of the " + open.length + " that are left."), best.length ? h("ul", null, ...best) : null);
  }
  /* over the ring: the link that has to go back, who you are, or the end */
  function top(d, rec, s, me){
    const P = S.parts, kids = [], acts = [];
    if (s.over){
      const w = s.win, l = w ? foe(w) : "", hi = Math.max(s.a, s.b), lo = Math.min(s.a, s.b), q = share(d, "end", s), owed = !!w && !rec.paid && !!me;
      kids.push(h("div", "du-end" + (w ? "" : " is-tie"), h("div", "du-end__t", h("h1", "du-h1 du-h1--name", loud("du-who", w ? (w === me ? "You win" : nameOf(d, w)) : "It's a tie"), el("span", null, w ? (w === me ? hi + " to " + lo + " over " + nameOf(d, l) : "wins " + hi + " to " + lo) : s.a + " all")), w ? null : el("p", "du-line", "Nobody does the thing. Run it back.")), h("div", "du-end__p", w ? STK.big("cheer", who_(d, w)) : STK.big("shrug", who_(d, "a")), w ? h("span", "du-end__l", STK.big("cry", who_(d, l))) : STK.big("shrug", who_(d, "b")))));
      if (w){ const p = paper(d, {head:"It is official", who:nameOf(d, l), paid:rec.paid}); if (owed) p.append(btn("Paid", "btn btn--small du-pay", () => { patch(rec, {paid:true}); if (linked(d)){ S.L.d.paid = true; S.L.Y.push(); } snd("stamp"); AR.buzz([30, 40]); S.sig = ""; paint(); AR.toast(l === me ? "Debt settled. Head up." : "Marked as paid. Honor restored."); })); kids.push(p); }
      acts.push(AR.btnIco("send", "Share the result", "btn btn--loud btn--wide is-go", q), AR.btnIco("swap", "Rematch", "btn btn--wide", () => rematch(d, me || "a")));
    } else if (rec.slow) kids.push(h("div", "pan du-ask", el("h2", null, d.to.name + " was faster"), el("p", "sub", "One link, one fight. Watch this one, or start your own."), AR.btnIco("bolt", "Call " + d.from + " out", "btn btn--wide is-go", () => { S.vs = d.from; S.stake = null; S.own = ""; S.picks = []; at(""); make(); })));
    else if (rec.role === "w") kids.push(h("div", "pan du-ask", el("h2", null, "Who are you?"), h("div", "du-ask__b", ...["a", "b"].map(r => { const b = btn("", "du-ask__g", () => { rec.role = r; keep(rec); S.sig = ""; paint(); }); b.append(head(d, r, "happy"), el("b", null, nameOf(d, r))); return b; })), el("p", "sub", "Just watching? Then sit back.")));
    else if (rec.role === "b" && rec.live && !(rec.sent && s.begun)){ const t = h("p", "du-tip", ico("check"), el("span")), w = x => { const y = x.word === "live" && linked(d); if (y && !rec.sent) patch(rec, {sent:true}); t.classList.toggle("is-on", y); t.firstChild.replaceWith(ico(y ? "check" : "clock")); t.lastChild.textContent = y ? d.from + " knows. Nothing to send back." : "No connection. " + d.from + " hears it when you are back."; t.hidden = !y && x.word !== "lost"; }; if (S.unw) S.unw(); if (S.L) S.unw = S.L.Y.watch(w); kids.push(t); }
    else if (rec.role === "b" && !rec.sent && !rec.live){ const q = share(d, "on"); kids.push(h("div", "du-send", h("p", null, el("b", null, "One more tap. "), "Send it back" + (s.begun ? " so " : " before kickoff, so ") + d.from + (d.to.steal >= 0 ? " sees your steal." : " knows it's on.")), AR.btnIco("send", "Send it back", "btn btn--loud btn--wide is-go", async () => { const r = await q(); if (r !== "no" && r !== "hand"){ patch(rec, {sent:true}); S.sig = ""; paint(); } }))); }
    else { const q = share(d, rec.role === "b" && !rec.live ? "on" : "fight", s); acts.push(AR.btnIco("send", rec.role === "b" && !rec.live ? "Send it back again" : "Share the fight", "btn btn--ghost btn--wide", q)); }
    if (rec.late) kids.push(h("p", "du-tip is-late", ico("clock"), h("span", null, el("b", null, "Came in after kickoff. "), (rec.live ? "" : "The link says ") + d.to.name + (rec.live ? "'s phone says yes at " : " was in at ") + AR.short(new Date(d.to.at * 1000).toISOString()) + ". You decide.")));
    AR.fill(P.top, ...kids); AR.fill(P.stk, s.over ? null : h("div", "du-stk", h("small", null, "The loser"), el("b", null, stakeOf(d) + "."))); acts.push(btn("All your duels", "linkbtn du-all", home)); AR.fill(P.act, ...acts);
  }
  /* same people, fresh lines, sides turned around: who had the over gets the under. The same men where they have a line again */
  function rematch(d, me){
    const flip = d.calls.map((c, i) => ({l:lineOf(c), s:other(sideOf(d, i, me))})); at(""); S.vs = nameOf(d, foe(me)); S.stake = d.stake; S.own = typeof d.stake === "string" ? d.stake : ""; S.picks = [];
    make().then(() => { if (S.view !== "make" || !root.querySelector(".kgrid .kc")) return; const used = new Set(), pool = AR.shuffle(free()).sort((a, b) => FAME(a) - FAME(b)); flip.forEach(f => { const l = pool.find(x => f.l && !used.has(x.who) && x.who === f.l.who && x.what === f.l.what) || pool.find(x => f.l && !used.has(x.who) && x.who === f.l.who && x.kind === "prop") || pool.find(x => !used.has(x.who) && !flip.some(y => y.l && y.l.who === x.who)); if (l){ used.add(l.who); S.picks.push({l, s:f.s}); } }); tray(true); cards(); AR.toast("Fresh lines. Sides turned around."); });
  }

  /* ---------- the picture for the chat: the same table, 1080 by 1350 ---------- */
  async function draw(d, kind, s){
    const W = 1080, H = 1350, c = el("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); await Promise.all(["700 100px ExileHead", "800 100px 'ExileHead'", "600 40px ExileText"].map(f => document.fonts.load(f)));
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1b4032"); g.addColorStop(.6, "#14302a"); g.addColorStop(1, "#0b1d15"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    [[270, "110,146,168"], [810, "176,126,68"]].forEach(([X, rgb]) => { const q = x.createRadialGradient(X, 340, 0, X, 340, 470); q.addColorStop(0, `rgba(${rgb},0.42)`); q.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = q; x.fillRect(0, 0, W, 820); });
    const fit = (t, face, max, w) => { let z = max; for (; z > 24; z -= 3){ x.font = face.replace("$", z + "px"); if (x.measureText(t).width <= w) break; } return z; }, shade = on => { x.shadowColor = on ? "rgba(2,12,7,0.55)" : "transparent"; x.shadowBlur = on ? 30 : 0; x.shadowOffsetY = on ? 12 : 0; }, LOUD = "700 $ ExileHead", UI = "600 $ ExileText"; x.textAlign = "center";
    const put = async (n, px, X, Y, w, flip) => { try { const im = await STK.image(n, px), k = w * im.height / im.width; x.save(); x.translate(X, Y); if (flip) x.scale(-1, 1); shade(true); x.drawImage(im, -w / 2, -k / 2, w, k); shade(false); x.restore(); } catch (_) {} };
    const over = kind === "end" && s, w = over ? s.win : "", bare = n => n.replace(new RegExp("[" + EMO + "]", "gu"), "").trim() || n, A = bare(d.from), B = bare(d.to ? d.to.name : "You"); let t1, t2;
    if (over && w){ await put(STK.big("cheer", who_(d, w)), 620, w === "a" ? 330 : 750, 370, 480); await put(STK.big("cry", who_(d, foe(w))), 380, w === "a" ? 800 : 280, 470, 280); t1 = (w === "a" ? A : B) + " wins"; t2 = Math.max(s.a, s.b) + " to " + Math.min(s.a, s.b) + " over " + (w === "a" ? B : A); }
    else { await put(STK.guy("smug", who_(d, "a")), 600, 285, 330, 430); await put(STK.guy("smug", who_(d, "b")), 600, 795, 330, 430, true); t1 = over ? "It's a tie" : kind === "call" ? A : A + " vs " + B; t2 = over ? "Nobody does the thing" : kind === "call" ? "calls you out." : kind === "on" ? "It's on." : "1 on 1"; }
    shade(true); x.fillStyle = "#fbf6eb"; const z1 = fit(t1, LOUD, 156, 980); x.fillText(t1, W / 2, 716); x.fillStyle = "#e3dccb"; fit(t2, LOUD, Math.min(80, z1), 960); x.fillText(t2, W / 2, 804); shade(false);
    const st = d.calls.map((_, i) => { const q = judge(d, i); return kind === "call" ? Object.assign(q, {win:null, st:"pre"}) : q; }); let y = 846; st.forEach(q => { x.fillStyle = "rgba(5,22,15,0.72)"; x.beginPath(); if (x.roundRect) x.roundRect(60, y, 960, 54, 14); else x.rect(60, y, 960, 54); x.fill(); const l = q.l, off = q.st === "out" || q.st === "push"; if (l){ x.fillStyle = off ? "#8ea69a" : "#fbf6eb"; x.font = "600 27px ExileText"; const mid = last(l) + " " + what(l); fit(mid, UI, 27, 560); x.fillText(mid, W / 2, y + 37); [["a", 74, "left", q.mine], ["b", 1006, "right", other(q.mine)]].forEach(([r, X, al, sd]) => { x.textAlign = al; x.fillStyle = off ? "#6f887c" : q.win === r ? "#7bd5a7" : q.win ? "#6f887c" : "#fbf6eb"; x.font = "700 34px ExileHead"; x.fillText((q.win === r ? "✓ " : "") + short(l, sd), X, y + 39); }); x.textAlign = "center"; } y += 62; });
    x.fillStyle = "#f3ece0"; x.save(); x.translate(W / 2, 1214); x.beginPath(); if (x.roundRect) x.roundRect(-480, -46, 960, 92, 22); else x.rect(-480, -46, 960, 92); x.fill(); x.fillStyle = "#0e2d20"; const sk = (w ? nameOf(d, foe(w)) : "The loser") + " " + stakeOf(d) + "."; fit(sk, "600 $ ExileText", 36, 900); x.fillText(sk, 0, 13); x.restore();
    x.textAlign = "left"; x.fillStyle = "#d5cfc1"; x.font = "600 32px ExileText"; x.fillText("joinexile.com/duel", 60, H - 32); x.textAlign = "right"; x.fillStyle = "#fbf6eb"; x.font = "700 50px ExileHead"; x.fillText("Exile.", W - 58, H - 30);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], "duel.png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));
  }

  /* ---------- live: one short link (room.js) for both phones. The buddy taps "It's on" and the challenger's phone knows it by itself, nothing has to come back ----------
     S.L is the line of the duel on the screen: Y (room.js), d what this phone knows, rec its place in the book. make: still being put together. via: this phone came in through the live link.
     Both phones end up the same: the first yes on the server is the yes. Before a yes the challenger's word counts, after it nothing changes any more but "paid". */
  const LIVE = !!(window.ROOM && ROOM.on), text_ = d => JSON.stringify([1, pack(d), d.paid ? 1 : 0]), inn = t => { try { const [v, c, p] = JSON.parse(t), d = v === 1 && typeof c === "string" ? read(c) : null; if (d && p) d.paid = true; return d; } catch (_) { return null; } };
  if (LIVE) document.querySelectorAll("[data-live]").forEach(n => { n.textContent = n.dataset.live; });      /* the words under the game tell the way it works right now */
  const quit = () => { if (S.L){ S.L.Y.stop(); S.L = null; } }, linked = d => !!(S.L && S.L.d.id === d.id && S.L.Y.live), QUIET = {live:"", saving:""};
  function blend(L, t){
    const x = inn(t), d = L.d; if (!x || x.id !== d.id) return; const paid = d.paid || x.paid;
    if (x.to){ if (L.rec && L.rec.role === "a" && !d.to && firm(x) !== firm(d) && !(L.rec.was || []).includes(firm(x))){ if (!L.bad) AR.toast("Somebody tried to change your calls. It did not work."); L.bad = true; return; }      /* a yes to other calls is no yes: my page goes on waiting, and room.js puts the real ones back */
      if (d.to && key(d) !== key(x)) L.slow = true; L.d = x; } else if (!d.to && !L.make && !(L.rec && L.rec.role === "a")) L.d = x;
    if (paid) L.d.paid = true;
  }
  const sync = (L, r, got, news) => ROOM.sync({kind:"duel", id:L.d.id, path:"/duel", room:r, got, read:() => text_(L.d), merge:t => blend(L, t), news, long:() => long(L.d)});
  /* the line of this duel. A duel of mine gets its short link right away, before anybody taps Send; somebody who only came to look at an old long link does not make one in the same second */
  function line(d, rec, more){
    if (!LIVE) return; const r = S.door && S.door.id === d.id ? S.door : null; S.door = null; if (S.L && S.L.d.id === d.id && !r){ if (d.to || !S.L.d.to) S.L.d = d; S.L.rec = rec; Object.assign(S.L, more); return; } quit();
    const L = S.L = Object.assign({d, rec, via:!!r}, more); if (r) blend(L, r.got.text); L.Y = sync(L, r && r.room, r && r.got, () => { if (S.L === L) news(L); }); if (L.Y.live){ if (!L.make) at(); return; }
    setTimeout(() => { if (S.L === L) L.Y.make().then(ok => { if (ok && S.L === L && !L.make) at(); }); }, rec && rec.role !== "w" || L.make ? 0 : 3000);
  }
  const chip = (words, cls) => { if (!S.L) return null; const n = ROOM.chip(S.L.Y, words); n.classList.add(cls || "du-chip"); return n; }, code_ = d => ROOM.show(S.L.Y, {title:"Who takes the other side?", line:"Point a phone at it. The first one who taps It's on has the fight.", text:TEXT.call(d)});
  /* something came in while the page is open */
  function news(L){
    const d = L.d; if (S.busy) return;
    if (S.view === "sent" && d.to){ arrive(d); return; } if (S.view === "poster"){ if (d.to) slow(d); else if (firm(d) !== firm(S.d)) poster(d); return; }
    if (S.view !== "fight") return; if (L.slow){ L.slow = false; slow(d); return; } if (d.paid && !S.rec.paid){ S.d.paid = true; if (S.rec.role === "w") S.rec.paid = true; else patch(S.rec, {paid:true}); if (S.rec.res || S.parts.act.parentNode.classList.contains("is-end")){ snd("stamp"); AR.toast("Paid. Honor restored."); } S.sig = ""; paint(); }
  }
  /* yes! The server's clock says when it got here: a game that started between that and the yes on the buddy's phone is told, like with the long link */
  async function arrive(d, quiet){
    const L = S.L, old = book().find(r => r.k === d.id), r = {k:key(d), code:pack(d), role:"a", at:Date.now(), live:true}; if (!quiet) S.d = d; S.busy = !quiet; const yes = d.to.at * 1000; let came = 0; const room = ROOM.has("duel", d.id);
    try { if (!has(d)) await ask(boardsOf(d)); const got = room && await ROOM.open(room, "duel"); came = got && Date.parse(got.at) || 0; } catch (_) {} if (d.calls.map(lineOf).filter(Boolean).some(l => { const t = Date.parse(l.starts); return t > yes && t <= came; })) r.late = true;
    if (old) drop(d.id); keep(r); if (quiet) return r; if (L) L.rec = r; if (S.view !== "sent"){ S.busy = false; return r; } await bell(d, true); S.busy = false; if (S.d === d) fight(d, r); return r;
  }
  /* one link, one fight: somebody else was a second faster */
  function slow(d){ const me = book().find(r => r.role === "b" && r.k.startsWith(d.id + ".") && r.k !== key(d)); if (me) drop(me.k); S.busy = false; if (S.L) S.L.slow = false; fight(d, {k:key(d), code:pack(d), role:"w", at:Date.now(), slow:true}); AR.buzz([20, 40, 20]); say(d.to.name + " was faster."); }
  /* the duels in the list that wait for something: is there a yes by now, did my yes get there? */
  async function look(list){
    const go = list.filter(r => { const d = read(r.code); return d && (!d.to && r.role === "a" || r.role === "b" && r.live && !r.sent) && ROOM.has("duel", d.id); }).slice(0, 6); let n = "";
    await Promise.all(go.map(async r => { const L = {d:read(r.code), rec:r}, was = !!L.d.to; L.Y = sync(L); await L.Y.look(); const w = L.Y.state.word; L.Y.stop(); if (L.bad || w !== "live") return; if (was){ if (!L.slow) patch(r, {sent:true}); return; } if (L.d.to && rec_(r.k)){ await arrive(L.d, true); n = L.d.to.name; } })); if (n && S.view === "home"){ const x = root.querySelector(".du-mine"); if (x) x.replaceWith(mine(book())); AR.toast(n + " said yes."); snd("horn"); } return !!n;
  }
  /* somebody comes in through a live link */
  async function through(r){
    const wall = k => { const [a, b] = ROOM.why(k); at(""); show("broken", none(a, b, k === "net" ? btn("Try again", "btn is-go", () => through(r)) : AR.btnIco("bolt", "Start a duel", "btn btn--loud is-go", start), btn("Your duels", "btn btn--ghost", home))); };
    quit(); S.d = null; if (r.cut) return wall("cut"); wait(); const my = S.go = (S.go || 0) + 1, got = await ROOM.open(r, "duel"); if (S.go !== my || S.view !== "load") return; const d = got.text ? inn(got.text) : null;
    if (d){ S.door = {id:d.id, room:r, got}; return open(d); } const had = got.no === "net" && book().find(q => { const x = read(q.code), k = x && ROOM.has("duel", x.id); return k && k.code === r.code; }); if (had) return saved({r:had, d:read(had.code)}); wall(got.no || "cut");
  }

  /* ---------- which page: from the address, and from what this device knows about the duel in it ---------- */
  /* the duel without its answer, cleaned until it does not change any more: two links are the same duel when this is the same */
  const firm = d => { let c = pack(Object.assign({}, d, {to:undefined})); for (let i = 0; i < 5; i++){ const x = read(c), n = x ? pack(x) : c; if (n === c) break; c = n; } return c; };
  const saved = x => { line(x.d, x.r); if (S.L && S.L.d.to && !x.d.to && x.r.role === "a"){ S.view = "sent"; arrive(S.L.d); return; } at(x.r.code); if (x.d.to) fight(x.d, x.r); else sent(x.d, x.r); };
  function fake(x){ quit(); S.d = null; at(x ? x.r.code : ""); show("broken", none("Nice try", "Somebody changed this link. " + (x ? "The duel you " + (x.r.role === "b" ? "said yes to" : "sent") + " is safe on this phone, call for call." : "Ask for the real one."), x ? btn("Show the real one", "btn btn--loud is-go", () => saved(x)) : null, btn("Your duels", "btn btn--ghost", home))); }
  async function open(d){
    const kin = book().filter(r => r.k === d.id || r.k.startsWith(d.id + ".")).map(r => ({r, d:read(r.code)})).filter(x => x.d), on = kin.filter(x => x.d.to), key_ = firm(d), pal = d.to && d.to.name;
    if (kin.length && !kin.some(x => firm(x.d) === key_)){ fake(on[0] || kin[0]); return; }
    const got = d.to ? kin.find(x => x.r.k === key(d)) || on.find(x => x.d.to.name === pal) : on[0] || kin[0];      /* one name, one answer: the first one counts */
    if (got){ saved(got); if (d.to && got.r.k !== key(d)) AR.toast((got.r.role === "b" ? "You" : pal) + " said yes once already. The first one counts."); return; }
    at(pack(d)); if (!d.to){ poster(d); return; }
    S.d = d; wait(); try { await ask(boardsOf(d)); } catch (e) { if (S.d === d && S.view === "load") show("err", none("The ring lights are out", e.message, btn("Try again", "btn is-go", () => open(d)))); return; } if (S.d !== d || S.view !== "load") return;
    const yes = d.to.at * 1000, starts = d.calls.map(lineOf).filter(Boolean).map(l => Date.parse(l.starts)); if (yes > AR.now() + 10 * MIN || NEED - starts.filter(t => t <= yes).length < LEAST){ fake(kin[0]); return; }      /* our own button never says yes tomorrow, and never to fewer than three */
    if (kin.some(x => x.r.role === "b" && x.r.live)){ slow(d); return; } if (!kin.some(x => x.r.role === "a")){ fight(d, {k:key(d), code:pack(d), role:"w", at:Date.now()}); return; }
    const r = {k:key(d), code:pack(d), role:"a", at:Date.now()}; if (starts.some(t => t > yes && t <= AR.now())) r.late = true; if (rec_(d.id)) drop(d.id); keep(r); await bell(d, true); if (S.d === d) fight(d, r);      /* the link came back: now both have the same fight */
  }
  function route(){
    AR.shut(); const live = window.ROOM && ROOM.at(); if (live){ through(live); return; } const m = /[#&]d=([^&]*)/.exec(location.hash); if (!m){ home(); return; } const d = read(m[1]); if (d){ open(d); return; }
    show("broken", none("Half a link", "This link got cut on the way. Ask your buddy to send it again, or start your own fight.", AR.btnIco("bolt", "Start a duel", "btn btn--loud is-go", start), btn("Your duels", "btn btn--ghost", home)));
  }
  addEventListener("hashchange", route); route();
})();
