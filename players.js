/* Players: the wall of stars. Every active man of both leagues as a jersey, search that answers while you type, the ten faces,
   the leaders, every team, the standings (?view=teams) and a slot machine that picks somebody.
   The top half is what /player and /team use too (window.PL): the small jersey card, status tags, stars, the calm error page.
   About 3,100 men are in memory, but a card is only drawn when the reader gets near it. */
(function(){
  "use strict";
  const {h, btn, ico} = AR, {el, $} = EX, PL = window.PL = {};
  PL.LG = {nfl:"NFL", nba:"NBA"};
  /* a gold or a light blue is too bright under cream letters: the same color as a deeper cloth */
  const lit = c => [.2126, .7152, .0722].reduce((s, w, i) => { const v = parseInt(c.slice(1 + i * 2, 3 + i * 2), 16) / 255; return s + w * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }, 0);
  PL.cloth = c => { let k = 1, x = c; while (/^#[0-9a-f]{6}$/i.test(c || "") && k > .4 && lit(x) > .206){ k -= .04; x = "#" + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join(""); } return x; };
  /* the one soft light behind a jersey: a third of the club's color over the felt. A black club would only make a hole in it: then a little cream */
  PL.dark = c => !/^#[0-9a-f]{6}$/i.test(c || "") || lit(c) < .012; PL.light = (t, g) => { const c = ART.team(t || "", g); return !c.k || PL.dark(c.c1) ? "rgba(243,236,218,.1)" : "color-mix(in srgb," + c.c1 + " 35%,transparent)"; };
  PL.dye = (n, t, g, t2) => { AR.dye(n, t, g, t2); n.style.setProperty("--c1", PL.cloth(ART.team(t || "", g).c1)); if (t2 !== undefined) n.style.setProperty("--d1", PL.cloth(ART.team(t2 || "", g).c1)); return n; };

  /* ---------- words and numbers ---------- */
  const UNIT = PL.UNIT = {"PASS YDS":"pass yards", "PASS TD":"TD passes", "RUSH YDS":"rush yards", "RUSH TD":"rush TDs", "REC YDS":"rec yards", "REC":"catches", "REC TD":"TD catches", TGT:"targets", TKL:"tackles", SACK:"sacks", INT:"picks", FG:"field goals", PUNTS:"punts", "KICK PTS":"kicking points", XP:"extra points", GP:"games", PTS:"points", REB:"rebounds", AST:"assists", "3PM":"threes", STL:"steals", BLK:"blocks", MIN:"minutes"};
  PL.unit = (k, v) => { const u = UNIT[k] || String(k || "").toLowerCase(); return Number(v) === 1 ? u.replace(/ches$/, "ch").replace(/s$/, "") : u; };
  PL.n = v => typeof v === "number" ? (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-US") : String(v === null || v === undefined ? "" : v);
  PL.url = p => "/player?id=" + encodeURIComponent(p.id) + "&league=" + p.g;
  PL.teamUrl = (t, g) => "/team?t=" + encodeURIComponent(t) + "&league=" + g;
  PL.names = n => { const s = String(n || "").trim(), k = s.indexOf(" ", /^[A-Z]\. \S+ /.test(s) ? 3 : 0); return k < 0 ? ["", s] : [s.slice(0, k), s.slice(k + 1)]; };
  PL.back = last => String(last || "").replace(/,? (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "");                      /* what is sewn on his back */
  PL.plain = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ø/g, "o").replace(/đ/g, "d").replace(/ł/g, "l").replace(/[.'’‘`]/g, "").replace(/[^a-z0-9#]+/g, " ").trim();
  const ST = {q:["Q", "Questionable"], questionable:["Q", "Questionable"], d:["D", "Doubtful"], doubtful:["D", "Doubtful"], dtd:["DTD", "Day to day"], "day to day":["DTD", "Day to day"], out:["Out", "Out"], ir:["IR", "Injured reserve"], "injured reserve":["IR", "Injured reserve"], ps:["PS", "Practice squad"], "practice squad":["PS", "Practice squad"], susp:["Susp", "Suspended"], suspended:["Susp", "Suspended"], suspension:["Susp", "Suspended"]};
  /* "Out" or "Injured reserve" to {s, words, bad}. Null when he can play */
  PL.st = s => { const k = String(s || "").toLowerCase(); if (!k || k === "active") return null; const x = ST[k] || [String(s).slice(0, 5), String(s)]; return {s:x[0], words:x[1], bad:/^(Out|IR|Susp)$/.test(x[0])}; };
  PL.tag = (s, long) => { const x = PL.st(s); return x ? el("span", "st" + (x.bad ? " st--bad" : ""), long ? x.words : x.s) : null; };
  const GROUPS = PL.GROUPS = {nfl:[["QB", "QB", "QB"], ["RB", "RB", "RB FB"], ["WR", "WR", "WR"], ["TE", "TE", "TE"], ["OL", "O line", "OT G C OL"], ["DL", "D line", "DE DT DL"], ["LB", "LB", "LB"], ["DB", "DB", "CB S DB"], ["K", "Kickers", "K P LS"]], nba:[["G", "Guards", "G"], ["F", "Forwards", "F"], ["C", "Centers", "C"]]};
  PL.inGroup = (p, k) => { const x = GROUPS[p.g].find(z => z[0] === k); return !x || x[2].split(" ").includes(p.pos); };

  /* ---------- everybody in a league, as objects. Kept for ten minutes ---------- */
  const thin = {}; PL.men = g => AR.api("players", {league:g}, thin[g] ? 0 : 600e3).then(d => {
    if (d.men) return d.men; thin[g] = !d.cols || !(d.rows || []).length; if (thin[g]) throw new Error("The list is still warming up. Try again in a minute."); const at = k => d.cols.indexOf(k), [I, N, T, U, P, F, K, V, S] = ["id", "name", "t", "num", "pos", "fame", "k1", "v1", "st"].map(at);
    d.men = d.rows.map((r, i) => { const [first, last] = PL.names(r[N]); return {id:String(r[I]), name:r[N], first, last, t:r[T] || "", num:r[U] || "", pos:r[P] || "", fame:r[F] || 0, k1:r[K], v1:r[V], st:S < 0 ? "" : r[S] || "", g, i}; }); return d.men;
  });

  /* ---------- the small jersey card ---------- */
  /* a very long name with a hyphen takes two lines, then nobody needs glasses */
  const two = PL.two = (cls, n) => n.length > 14 && n.includes("-") ? el("b", (cls + " is-two").trim(), n.replace("-", "-\u200b")) : null;
  PL.stat = p => p.v1 && p.k1 ? h("span", "pc__v", el("b", null, PL.n(p.v1)), el("small", null, PL.unit(p.k1, p.v1))) : h("span", "pc__v pc__v--no", el("small", null, "No stats yet"));
  PL.card = (p, o) => {
    o = o || {}; const a = el("a", "pc"), x = PL.st(p.st); a.href = PL.url(p); PL.dye(a, p.t, p.g);
    const top = h("span", "pc__a", ART.jersey(p.t, p.num, p.g), o.ball ? h("span", "pc__b", STK.ball(p.g)) : null); top.dataset.t = p.t;
    a.append(top, h("span", "pc__in", el("span", "pc__f", p.first || " "), two("pc__n", p.last) || AR.big("pc__n", p.last), h("span", "pc__p", p.sub || [p.pos, p.t].filter(Boolean).join(" · "), x ? el("span", "st" + (x.bad ? " st--bad" : ""), x.s) : null), PL.stat(p)));
    return AR.spoken(a, p.name + ", " + [p.pos, ART.team(p.t, p.g).nick, p.num ? "number " + p.num : ""].filter(Boolean).join(", ") + (x ? ". " + x.words : "") + (p.v1 ? ". " + PL.n(p.v1) + " " + PL.unit(p.k1, p.v1) : ""));
  };
  /* A grid that fills itself as the reader comes near its end: never more than 60 new cards at once, a dozen a frame. Gives back a stop */
  PL.wall = (grid, list, o) => {
    o = o || {}; let i = 0, off = false, busy = false; const end = el("i", "pg__end"); end.setAttribute("aria-hidden", "true");
    const some = n => { const f = document.createDocumentFragment(), z = Math.min(list.length, i + n); for (; i < z; i++) f.append(o.make ? o.make(list[i]) : PL.card(list[i], o)); grid.append(f); };
    grid.replaceChildren(); some(o.first || 24); grid.after(end);
    const more = () => { if (busy || off || i >= list.length) return; busy = true; let left = 60; const step = () => { if (off) return; some(Math.min(12, left)); left -= 12; if (left > 0 && i < list.length) requestAnimationFrame(step); else { busy = false; if (i >= list.length){ see.disconnect(); end.remove(); } else { see.unobserve(end); see.observe(end); } } }; requestAnimationFrame(step); };
    const see = new IntersectionObserver(x => { if (x.some(e => e.isIntersecting)) more(); }, {rootMargin:"1100px 0px"}); if (i < list.length) see.observe(end); else end.remove();
    return () => { off = true; see.disconnect(); end.remove(); };
  };
  /* The bar of chips gets a ground of its own only while it is stuck to the top of the window. Above it, for the eye of the browser, a line nobody sees. Everything below the top counts as in sight, or a jump down the page would go unnoticed */
  PL.stuck = bar => { const s = el("i", "pl-edge"); s.setAttribute("aria-hidden", "true"); bar.before(s); new IntersectionObserver(x => { const e = x[x.length - 1]; bar.classList.toggle("is-stuck", !e.isIntersecting && e.boundingClientRect.top < 100); }, {rootMargin:(matchMedia("(min-width:900px)").matches ? 6 : bar.id === "pl-bar" ? 58 : 0) - document.querySelector(".top").offsetHeight + "px 0px 99999px 0px"}).observe(s); };
  PL.chip = (text, on, fn, more) => { const b = btn("", "pchip", fn); b.append(...[].concat(more || [], text)); b.setAttribute("aria-pressed", String(!!on)); return b; };

  /* ---------- stars: the men and the teams somebody follows, on this device ---------- */
  PL.stars = k => { const x = AR.store.get(k); return Array.isArray(x) ? x : []; };
  PL.star = (k, same, what, name) => {      /* a button that remembers. same(x): is it this one; what: what to keep */
    const b = btn("", "starb"), say = on => { b.setAttribute("aria-pressed", String(on)); b.replaceChildren(ico("star"), el("span", null, on ? "Following" : "Follow")); b.setAttribute("aria-label", (on ? "Following " : "Follow ") + name); };
    say(PL.stars(k).some(same)); b.addEventListener("click", () => { const list = PL.stars(k), on = !list.some(same); AR.store.set(k, on ? [what].concat(list).slice(0, 60) : list.filter(x => !same(x))); say(on); AR.buzz(12); if (on){ b.classList.remove("is-new"); void b.offsetWidth; b.classList.add("is-new"); } AR.toast(on ? "You follow " + name + " now." : "Unfollowed " + name + "."); }); return b;
  };

  /* two arrows in the heading that move a row, for people with a mouse. A phone swipes */
  PL.arrows = (head, rail) => { if (!head || !rail || !matchMedia("(hover:hover) and (pointer:fine)").matches) return; const old = head.querySelector(".arrs"); if (old) old.remove(); const go = d => rail.scrollBy({left:d * rail.clientWidth * .8, behavior:AR.CALM.matches ? "auto" : "smooth"}), b = btn("", "arr", () => go(-1)), n = btn("", "arr", () => go(1)), box = h("span", "arrs", b, n); b.append(ico("back")); n.append(ico("next")); b.setAttribute("aria-label", "Back"); n.setAttribute("aria-label", "More"); const say = () => { const max = rail.scrollWidth - rail.clientWidth; box.hidden = max < 8; b.disabled = rail.scrollLeft < 4; n.disabled = rail.scrollLeft > max - 4; }; rail.addEventListener("scroll", say, {passive:true}); head.append(box); requestAnimationFrame(say); if (window.ResizeObserver) new ResizeObserver(say).observe(rail); };

  /* a jersey or a helmet with all its parts inside it, so it can be drawn on a picture (its parts live in the page otherwise) */
  PL.whole = svg => { const need = new Map(), c = svg.cloneNode(true), d = document.createElementNS("http://www.w3.org/2000/svg", "defs"), find = n => { for (const a of n.attributes) for (const m of String(a.value).matchAll(/#([a-z][\w-]*)/gi)){ const x = need.has(m[1]) ? null : document.getElementById(m[1]); if (x){ need.set(m[1], x); find(x); } } for (const k of n.children) find(k); }; find(svg); need.forEach(n => d.append(n.cloneNode(true))); c.prepend(d); return c; };

  /* nothing here, or it did not load: a sticker, a sentence, a way out */
  PL.oops = (title, text, ...acts) => h("section", "pan none oops", STK.empty("search"), el("h1", null, title), el("p", null, text), h("div", "actions", ...acts));
  PL.link = (text, cls, url) => { const a = el("a", cls, text); a.href = url; return a; };
  PL.say = e => e && e.message && !/^(Type|Reference|Range|Syntax)Error$/.test(e.name) ? e.message : "Something came back wrong. Try again in a minute.";      /* our own words to the reader, never the machine's */
  PL.gone = e => /^no such|nothing here|nobody|not found/i.test(e && e.message || "");
  /* what a club was called when it drafted somebody: [last draft with that name, name, first one]. Same nickname in a new city needs no line (Rams, Raiders, Chargers, Nets, Grizzlies).
     Washington's football team had two older names, the city says it for both */
  const OLD = {nba:{OKC:[2008, "SuperSonics"], NO:[2012, "Hornets"], CHA:[2013, "Bobcats", 2004], WSH:[1996, "Bullets"]}, nfl:{WSH:[2021, "Washington"], TEN:[1998, "Oilers"]}};
  PL.was = (t, year, g) => { const o = OLD[g][t]; return o && year <= o[0] && year >= (o[2] || 0) ? o[1] : ART.team(t, g).nick || t; };
  /* a season by its first year: 2018 on grass, 2018/19 in the NBA */
  PL.year = (y, g) => g === "nba" ? y + "/" + String((y + 1) % 100).padStart(2, "0") : String(y);
  /* "4th best defense", "worst defense", in words from its place out of n */
  PL.def = (r, n) => r <= n / 2 ? (r === 1 ? "best" : EX.ord(r) + " best") : (r === n ? "worst" : EX.ord(n - r + 1) + " worst");

  /* the standings of a list of teams, one row a team */
  PL.row = (t, g, o) => {
    o = o || {}; const a = h("a", "tr" + (o.me ? " is-me" : "")); a.href = PL.teamUrl(t.t, g); PL.dye(a, t.t, g); if (o.me) a.setAttribute("aria-current", "true");
    a.append(el("span", "tr__k", String(o.k)), h("span", "tr__m", ART.mark(t.t, g)), h("span", "tr__t", el("b", null, t.nick), el("small", null, o.small || t.fate || t.city)), el("span", "tr__r", t.w + "-" + t.l + (t.d ? "-" + t.d : "")), el("span", "tr__s" + (/^W/.test(t.streak) ? " is-w" : ""), /^[WL]\d/.test(t.streak || "") ? t.streak : ""));
    return AR.spoken(a, o.k + ". " + t.name + ", " + AR.plural(t.w, "win") + ", " + AR.plural(t.l, "loss", "losses") + (t.fate ? ". " + t.fate : ""));
  };

  /* ---------- the search: answers on every letter, knows nicknames and forgives spelling. gs: the leagues to look in ---------- */
  const WORDS = {QB:"quarterback", RB:"running back", FB:"fullback", WR:"wide receiver", TE:"tight end", OT:"tackle offensive line", G:"guard", C:"center", LB:"linebacker", CB:"cornerback", S:"safety", DE:"defensive end", DT:"defensive tackle", K:"kicker", P:"punter", LS:"long snapper", F:"forward"};
  /* what everybody calls them */
  const AKA = {}; "cmc=christian mccaffrey,jsn=jaxon smith njigba,arsb=amon ra st brown,jj=justin jefferson,lj=lamar jackson,king henry=derrick henry,cheetah=tyreek hill,mhj=marvin harrison jr,btj=brian thomas jr,jt=jonathan taylor,tmac=tetairoa mcmillan,k9=kenneth walker iii,joey b=joe burrow,danny dimes=daniel jones,tlaw=trevor lawrence,etn=travis etienne jr,obj=odell beckham jr,dhop=deandre hopkins,cd=ceedee lamb,arod=aaron rodgers,kd=kevin durant,wemby=victor wembanyama,sga=shai gilgeous alexander,king james bron=lebron james,greek freak=giannis antetokounmpo,ad brow=anthony davis,ant man=anthony edwards,steph chef curry=stephen curry,kat=karl anthony towns,beard=james harden,joker=nikola jokic,uncle drew=kyrie irving,dame time=damian lillard,jb=jaylen brown,jt=jayson tatum,cp3=chris paul,pg13=paul george,russ=russell westbrook,jimmy buckets=jimmy butler iii,melo=lamelo ball,jjj=jaren jackson jr,mpj=michael porter jr,dlo=dangelo russell,luka magic=luka doncic,book=devin booker,spida=donovan mitchell,ice trae=trae young,fvv=fred vanvleet,kcp=kentavious caldwell pope,process=joel embiid,jdub=jalen williams,podz=brandin podziemski".split(",").forEach(x => { const [a, n] = x.split("="); AKA[n] = a; });
  const hay = PL.hay = {}; PL.index = (g, men) => { if (hay[g]) return; const T = {}; men.forEach(p => { const c = T[p.t] || (T[p.t] = (() => { const x = ART.team(p.t, g); return " " + PL.plain(p.t + " " + x.city + " " + x.nick) + " " + g; })()), n = PL.plain(p.name); p.hw = n.split(" "); p.hk = " " + (AKA[n] || "") + " "; p.hn = " " + n + " " + n.replace(/ /g, ""); p.hl = " " + PL.plain(PL.back(p.last)); p.ho = c + " " + p.pos.toLowerCase() + " " + (WORDS[p.pos] || ""); }); hay[g] = men; };
  PL.find = (q, gs) => {
    const w = PL.plain(q).split(" ").filter(Boolean); if (!w.length) return []; const out = [];
    for (const g of gs) for (const p of hay[g] || []) {
      let s = 0; for (const t of w) { const num = /^#?(\d{1,2})$/.exec(t); if (num){ if (p.num === num[1]) { s += 60; continue; } s = -1; break; } if (t[0] === "#"){ s = -1; break; } if (p.hk.includes(" " + t + " ")) s += 130; else if ((p.hl + " ").startsWith(" " + t + " ")) s += 105; else if (p.hw.includes(t)) s += 98; else if (t.length > 3 && p.hk.includes(" " + t)) s += 85; else if (p.hl.startsWith(" " + t)) s += 80; else if (p.hn.includes(" " + t)) s += 70; else if ((p.ho + " ").includes(" " + t + " ")) s += 50; else if (t.length > 1 && p.ho.includes(" " + t)) s += 34; else if (t.length > 2 && p.hn.includes(t)) s += 20; else { s = -1; break; } }
      if (s > 0) out.push([s + p.fame / 2.2 + (g === gs[0] ? 3 : 0), p]);
    }
    return out.sort((a, b) => b[0] - a[0]).map(x => x[1]);
  };
  /* nobody by that name: then somebody spelled a bit like it. How many letters are wrong, missing, extra or swapped, up to max. His name may be longer than what was typed so far */
  const off = (a, b, max) => { let p2 = [], p = Array.from({length:b.length + 1}, (_, j) => j); for (let i = 1; i <= a.length; i++){ const r = [i]; let low = i; for (let j = 1; j <= b.length; j++){ r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p2[j - 2] + 1); if (r[j] < low) low = r[j]; } if (low > max) return 9; p2 = p; p = r; } return Math.min(p[b.length], a.length > 4 && b.length > a.length ? Math.min(...p.slice(a.length - 1)) + .5 : 9); };
  PL.near = (q, gs) => {
    const w = PL.plain(q).split(" ").filter(Boolean); if (!w.some(t => t.length > 3 && /^[a-z]+$/.test(t))) return []; const out = [];
    for (const g of gs) for (const p of hay[g] || []) { let s = 0; for (const t of w) { if (p.num === t.replace("#", "") || (p.ho + " ").includes(" " + t + " ")){ s += 20; continue; } const max = t.length < 4 ? 0 : t.length < 6 ? 1 : t.length < 9 ? 2 : 3; let d = 9; for (const n of p.hw) if (Math.abs(n.length - t.length) <= max || n.length > t.length) d = Math.min(d, off(t, n, max)); if (d > max){ s = -1; break; } s += 60 - d * 22; } if (s > 0) out.push([s + p.fame / 2.2 + (g === gs[0] ? 3 : 0), p]); }
    return out.sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1]);
  };

  /* =====================================================  the players page  ===================================================== */
  if (!$("pl-grid")) return;
  const S = {g:AR.league(), pos:EX.q.get("pos") || "", sort:/^(name|num)$/.test(EX.q.get("sort") || "") ? EX.q.get("sort") : "fame", q:EX.q.get("q") || "", view:EX.q.get("view") === "teams" ? "teams" : "men", by:"div"}, root = document.documentElement;
  const other = g => g === "nfl" ? "nba" : "nfl", lap = () => matchMedia("(min-width:900px)").matches;
  const keep = push => { const u = new URL(location.href), put = (k, v) => v ? u.searchParams.set(k, v) : u.searchParams.delete(k); put("league", S.g); put("view", S.view === "teams" ? "teams" : ""); put("pos", S.pos); put("sort", S.sort === "fame" ? "" : S.sort); put("q", S.q); history[push ? "pushState" : "replaceState"](null, "", u.pathname + u.search); };
  const sorry = (box, e, again) => box.replaceChildren(h("div", "pan none", STK.empty("oops"), el("p", null, PL.say(e)), h("div", "actions", btn("Try again", "btn is-go", again))));

  /* the top */
  const spinB = $("pl-spin"); spinB.append(ico("dice"), h("span", null, "Random", el("span", "pl-spin__w", " player"))); spinB.addEventListener("click", () => spin());
  $("pl-x").append(ico("x"));
  const league = () => AR.fill("pl-lg", AR.leagues(S.g, g => { S.g = g; S.pos = ""; keep(); show(); }));
  const fan = men => AR.fill("pl-fan", ...[men[1], men[0], men[2]].filter(Boolean).map(p => ART.jersey(p.t, p.num, p.g))), fanT = teams => { const top = teams.slice().sort((a, b) => b.pct - a.pct); AR.fill("pl-fan", ...[top[1], top[0], top[2]].filter(Boolean).map((t, i) => ART.mark(t.t, S.g, i === 2))); };

  /* every team in a row: tap one for its page */
  const rail = () => { const all = ART.all[S.g].slice().sort((a, b) => ART.team(a, S.g).city.localeCompare(ART.team(b, S.g).city) || a.localeCompare(b)); $("pl-rail").replaceChildren(...all.map(t => { const c = ART.team(t, S.g), a = h("a", "tm clubt" + (c.nick.length > 9 ? " is-long" : ""), h("span", "tm__m clubt__m", ART.mark(t, S.g)), el("b", null, c.nick)); a.href = PL.teamUrl(t, S.g); a.title = c.city + " " + c.nick; return PL.dye(AR.spoken(a, a.title), t, S.g); })); $("pl-rail").scrollLeft = 0; PL.arrows($("pl-teams").querySelector(".hd"), $("pl-rail")); };

  /* the ten biggest names, as cards somebody would want to own */
  const face = (p, i) => {                    /* with no place (i is null) the corner says his position: the one man a search found */
    const lone = i === null, corner = lone ? (p.pos.length < 3 ? p.pos : "") : String(i + 1);
    const c = ART.team(p.t, p.g), x = PL.st(p.st), art = h("span", "fc__a", h("span", "fc__j", ART.jersey(p.t, p.num, p.g))), foil = el("span", "fc__foil"); art.dataset.t = p.t; foil.setAttribute("aria-hidden", "true");
    const a = h("a", "fc" + (i === 0 ? " is-one" : ""), art, corner ? el("span", "fc__k" + (lone ? " fc__k--pos" : ""), corner) : null, x ? el("span", "st" + (x.bad ? " st--bad" : ""), x.words) : null, h("span", "fc__in", el("span", "fc__f", p.first), AR.big("fc__n", p.last), h("span", "fc__r", h("span", "fc__m", ART.mark(p.t, p.g)), h("span", "fc__v", p.v1 ? el("b", null, PL.n(p.v1)) : null, el("small", null, p.v1 ? PL.unit(p.k1, p.v1) : "No stats yet")))), foil);
    a.href = PL.url(p); PL.dye(a, p.t, p.g); a.style.setProperty("--lt", PL.light(p.t, p.g)); AR.spoken(a, (lone ? "" : "Number " + (i + 1) + ", ") + [p.name, p.pos, (c.city + " " + c.nick).trim()].filter(Boolean).join(", ") + (p.v1 ? ". " + PL.n(p.v1) + " " + PL.unit(p.k1, p.v1) : "") + (x ? ". " + x.words : "")); return a;
  };

  /* the leaders: three jerseys on steps, and all ten in a pop out */
  const PER = {nba:"A game", nfl:"This season"};
  const pod = (c, g) => {
    const man = (r, k) => { if (!r) return el("span", "pod__m pod__m--" + k); const a = h("a", "pod__m pod__m--" + k, ART.jersey(r.t, r.num, g), h("span", "pod__s", h("span", "pod__n", PL.two("", PL.back(PL.names(r.name)[1])) || AR.big("", PL.back(PL.names(r.name)[1]))), el("b", null, PL.n(r.v)), el("i", null, EX.ord(k)))); a.href = PL.url({id:r.id, g}); return AR.spoken(a, EX.ord(k) + ", " + r.name + ", " + PL.n(r.v)); };
    const all = btn("Top ten", "pod__all", () => ten(c, g)); all.setAttribute("aria-label", "Top ten, " + c.label); all.append(ico("next"));
    return h("article", "pan pod", h("div", "pod__h", h("h3", null, c.label), all), h("div", "pod__in", man(c.rows[1], 2), man(c.rows[0], 1), man(c.rows[2], 3)));
  };
  const ten = (c, g) => { const top = Math.max(1e-9, ...c.rows.map(r => Number(r.v) || 0)); AR.sheet(c.label, el("p", "sub", (g === "nba" ? "Best in the NBA, a game." : "Best in the NFL, this season.")), h("ol", "tenl", ...c.rows.map((r, i) => { const a = h("a", "tl", el("span", "tl__k", String(i + 1)), h("span", "tl__j", ART.jersey(r.t, r.num, g)), h("span", "tl__t", el("b", null, r.name), h("span", "tl__b", el("i"))), el("span", "tl__v", PL.n(r.v))); a.href = PL.url({id:r.id, g}); PL.dye(a, r.t, g); a.querySelector(".tl__b i").style.width = Math.max(4, r.v / top * 100) + "%"; return h("li", null, a); }))); };

  /* everybody: chips, a sort, the grid */
  let stop = null, turn = 0; const SORT = {fame:(a, b) => a.i - b.i, name:(a, b) => a.last.localeCompare(b.last) || a.first.localeCompare(b.first), num:(a, b) => (a.num === "" ? 200 : Number(a.num) - (a.num === "00" ? .5 : 0)) - (b.num === "" ? 200 : Number(b.num) - (b.num === "00" ? .5 : 0)) || a.i - b.i};
  const everybody = men => {
    const list = men.filter(p => !S.pos || PL.inGroup(p, S.pos)); if (S.sort !== "fame") list.sort(SORT[S.sort]);
    $("pl-count").textContent = AR.num(list.length) + (list.length === 1 ? " man" : " men"); if (stop) stop();
    /* the page has an end: the best known ones, and the other 2,500 only for who asks. A position or a sort is asking too */
    const box = $("pl-grid"), cols = getComputedStyle(box).gridTemplateColumns.split(" ").length, cut = !S.pos && S.sort === "fame" && !S.all && list.length > 60 ? cols * (lap() ? 3 : 5) : 0; let b = $("pl-more"); stop = PL.wall(box, cut ? list.slice(0, cut) : list, {first:cut || (S.all ? 60 : 24)});
    if (!cut){ if (b) b.remove(); return; } if (!b){ b = btn("", "btn btn--wide pl-more"); b.id = "pl-more"; box.after(b); } b.textContent = "Show all " + AR.num(list.length); b.onclick = () => { S.all = true; everybody(men); const next = box.children[cut]; if (next) next.focus({preventScroll:true}); };
  };
  const bar = men => {
    const go = fn => () => { const deep = $("pl-grid").getBoundingClientRect().top < 130; fn(); keep(); AR.buzz(8); bar(men); everybody(men); if (deep) scrollTo({top:$("pl-grid").getBoundingClientRect().top + scrollY - (lap() ? 176 : 142)}); };
    const chips = h("div", "rail pchips", PL.chip("All", !S.pos, go(() => { S.pos = ""; })), ...GROUPS[S.g].map(([k, w]) => PL.chip(w, S.pos === k, go(() => { S.pos = k; })))); chips.setAttribute("role", "group"); chips.setAttribute("aria-label", "Position");
    const had = $("pl-bar").querySelector(".pchips"), left = had ? had.scrollLeft : 0, sort = h("div", "seg seg--small", ...[["fame", "Fame"], ["name", "Name"], ["num", "Number"]].map(([k, w]) => { const b = btn(w, "", go(() => { S.sort = k; })); b.setAttribute("aria-pressed", String(S.sort === k)); return b; })); sort.setAttribute("role", "group"); sort.setAttribute("aria-label", "Sort by");
    const at = document.activeElement && $("pl-bar").contains(document.activeElement) ? document.activeElement.textContent : ""; $("pl-bar").replaceChildren(sort, chips); chips.scrollLeft = left; if (at){ const b = [...$("pl-bar").querySelectorAll("button")].find(x => x.textContent === at); if (b) b.focus({preventScroll:true}); }
  };
  /* today's argument: two big names who do the same job, the same two for everybody all day. A tap settles it */
  const argue = men => {
    const g = S.g, dice = AR.rng("argue " + g + " " + AR.day()), top = men.filter(p => p.v1 && p.num && !/^(K|P|LS|OT|OL)$/.test(p.pos) && (g === "nba" || !/^(G|C)$/.test(p.pos))).slice(0, 44), a = top[Math.floor(dice() * Math.min(30, top.length))], pal = a ? top.filter(p => p !== a && p.pos === a.pos && p.t !== a.t && p.k1 === a.k1).sort((x, y) => Math.abs(x.i - a.i) - Math.abs(y.i - a.i)).slice(0, 4) : [], b = pal[Math.floor(dice() * pal.length)], n = $("pl-vs"); n.hidden = !b; if (!b) return;
    n.classList.remove("skel"); n.href = PL.url(a) + "&vs=" + b.id; n.replaceChildren(el("small", "argue__k", "Today's argument"), ART.jersey(a.t, a.num, g), h("span", "argue__t", el("b", "argue__q", PL.back(a.last) + " or " + PL.back(b.last) + "?"), h("span", "argue__go", "Settle it", ico("next"))), ART.jersey(b.t, b.num, g)); AR.spoken(n, "Today's argument. " + a.name + " or " + b.name + "? Settle it"); PL.dye(n, a.t, g, b.t);
  };
  const mine = men => { const ids = new Set(PL.stars("stars").filter(x => x.league === S.g).map(x => String(x.id))), list = men.filter(p => ids.has(p.id)); AR.fill("pl-stars", ...(list.length ? [h("div", "hd hd--first", el("h2", null, "You follow"), el("span", "pl-note n", String(list.length))), h("div", "rail pcs", ...list.map(p => PL.card(p)))] : [])); };

  /* ---------- the search on this page ---------- */
  const teamsFor = q => { const w = PL.plain(q); if (w.length < 2) return []; const out = []; for (const g of [S.g, other(S.g)]) for (const t of ART.all[g]) { const c = ART.team(t, g), n = " " + PL.plain(c.city + " " + c.nick) + " " + t.toLowerCase(); if (n.includes(" " + w)) out.push([t, g, c]); } return out.slice(0, 4); };
  let halt = null, tick = 0, first = null; const drawn = new Map(), again = p => { const k = p.g + p.id; let n = drawn.get(k); if (!n){ if (drawn.size > 400) drawn.clear(); drawn.set(k, n = PL.card(p, {ball:true})); } return n; };      /* a card drawn for one letter is still good for the next */
  const look = () => {
    tick = 0; const q = S.q.trim(), box = $("pl-hits"), on = !!q; root.classList.toggle("pl-is-find", on); $("pl-x").hidden = !on; if (halt){ halt(); halt = null; } if (!on){ box.hidden = true; box.replaceChildren(); $("pl-say").textContent = ""; first = null; return; }
    const gs = [S.g, other(S.g)]; let men = PL.find(q, gs); const clubs = teamsFor(q), guess = !men.length && !clubs.length; if (guess) men = PL.near(q, gs); const wait = !hay.nfl || !hay.nba; first = men[0] || null; box.hidden = false; $("pl-say").textContent = men.length ? AR.plural(men.length, "player") : wait ? "" : "Nobody";
    const head = h("div", "hd hd--first", h("h2", null, men.length && guess ? "Did you mean" : men.length ? AR.num(men.length) + (men.length === 1 ? " player" : " players") : wait ? "Looking" : "Nobody"), clubs.length ? h("div", "tmr", ...clubs.map(([t, g, c]) => { const a = h("a", "tmb", ART.mark(t, g), el("span", null, c.nick)); a.href = PL.teamUrl(t, g); return AR.spoken(a, c.city + " " + c.nick + ", the team"); })) : null);
    if (!men.length){ box.replaceChildren(head, wait ? h("div", "pg", ...Array.from({length:6}, () => el("i", "skel pc"))) : h("div", "pan none", STK.empty("search"), el("p", null, "Nobody by that name. Try his last name, a team or a number."), h("div", "actions", btn("Clear the search", "btn", clear), PL.link("Make your own card", "btn", "/rookie")))); return; }
    if (men.length === 1) {                   /* one man: the big card, and the men he plays with */
      const p = men[0], old = box.querySelector(".pl-one"); if (old && old._p === p){ box.firstChild.replaceWith(head); return; } const one = h("div", "pl-one", face(p, null)); one._p = p; box.replaceChildren(head, one); if (!p.t) return;
      PL.men(p.g).then(all => { const mates = all.filter(x => x.t === p.t && x.id !== p.id).slice(0, lap() ? 12 : 9); if (first !== p || !one.isConnected || !mates.length) return; one.append(h("section", "pl-mates", h("div", "hd", h("h2", null, "More " + ART.team(p.t, p.g).nick), PL.link("The team", null, PL.teamUrl(p.t, p.g))), h("div", "pg", ...mates.map(x => PL.card(x))))); }).catch(() => {}); return;
    }
    const grid = el("div", "pg"); box.replaceChildren(head, grid); halt = PL.wall(grid, men, {make:again, first:lap() ? 24 : 12});
  };
  const input = $("pl-q"), type = () => { S.q = input.value; both(); if (!tick) tick = requestAnimationFrame(look); clearTimeout(type.t); type.t = setTimeout(keep, 400); };
  const clear = () => { input.value = ""; type(); input.focus(); };
  const both = () => { for (const g of ["nfl", "nba"]) if (!hay[g]) PL.men(g).then(m => { if (hay[g]) return; PL.index(g, m); if (S.q) look(); }).catch(() => {}); };
  input.addEventListener("input", type); input.addEventListener("focus", both, {once:true}); $("pl-x").addEventListener("click", clear);
  input.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); if (tick){ cancelAnimationFrame(tick); look(); } if (first) location.href = PL.url(first); } else if (e.key === "Escape" && input.value){ e.preventDefault(); clear(); } });
  document.addEventListener("keydown", e => { if (e.key === "/" && !e.metaKey && !e.ctrlKey && !AR.open() && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){ e.preventDefault(); input.focus(); } });

  /* ---------- the slot machine: a team, a jersey, a position, and they all belong to one man ---------- */
  async function spin(){
    AR.buzz(14); let men; try { men = await PL.men(S.g); } catch (e) { AR.toast(PL.say(e), true); return; }
    const known = men.filter(p => p.fame >= 14 && p.t && p.num), man = known[Math.floor(Math.random() * known.length)] || men[0], any = () => known[Math.floor(Math.random() * known.length)] || man, H = 118;
    const reel = (n, draw) => { const s = el("span", "slot__s"); for (let i = 0; i < n; i++) s.append(h("span", "slot__c", draw(any()))); s.append(h("span", "slot__c", draw(man))); return {w:h("span", "slot__w", s), s, n}; };
    const R = [reel(12, p => ART.mark(p.t, p.g)), reel(19, p => ART.jersey(p.t, p.num, p.g)), reel(26, p => el("b", null, p.pos))], art = h("div", "slot kart", h("span", "slot__in", ...R.map(r => r.w))); art.setAttribute("aria-hidden", "true");
    const name = h("div", "slot__n", el("span", "slot__q", "Who is it going to be?")), go = PL.link("See his card", "btn is-go btn--loud", PL.url(man)), again = btn("Spin again", "btn btn--ghost", spin), acts = h("div", "slot__go", go, again); go.hidden = true; again.disabled = true; name.setAttribute("role", "status");
    AR.sheet("Random player", art, name, acts);
    const land = () => { PL.dye(art, man.t, man.g); art.classList.add("is-done"); const c = ART.team(man.t, man.g); name.replaceChildren(el("span", "slot__f", man.first), AR.big("slot__l", man.last), el("span", "slot__t", [man.pos, "number " + man.num, c.city + " " + c.nick].join(", "))); go.hidden = false; again.disabled = false; go.focus({preventScroll:true}); AR.buzz([14, 30, 40]); };
    if (AR.CALM.matches || !art.animate){ R.forEach(r => { r.s.style.transform = "translateY(" + -r.n * H + "px)"; }); land(); return; }
    await Promise.all(R.map((r, i) => { const a = r.s.animate([{transform:"translateY(0)"}, {transform:"translateY(" + (-r.n * H - 14) + "px)", offset:.86}, {transform:"translateY(" + -r.n * H + "px)"}], {duration:1150 + i * 620, easing:"cubic-bezier(.16,.66,.3,1)", fill:"forwards"}); return a.finished.then(() => { r.w.classList.add("is-in"); AR.buzz(16); }).catch(() => {}); }));
    if (art.isConnected) land();
  }

  /* ---------- the standings ---------- */
  const CONF = {nfl:[["AFC", 7], ["NFC", 7]], nba:[["East", 10], ["West", 10]]};
  async function table(){
    const box = $("pl-table"), g = S.g, mark = ++turn; if (!box.firstChild) box.append(...Array.from({length:4}, () => el("i", "skel tb")));
    try {
      const d = await AR.api("teams", {league:g}, 60e3); if (mark !== turn || S.view !== "teams") return; if (!(d.teams || []).length) throw new Error("The standings are not in yet. Try again in a minute.");
      const by = h("div", "seg seg--small", ...[["div", "Divisions"], ["seed", "Playoff race"]].map(([k, w]) => { const b = btn(w, "", () => { S.by = k; AR.buzz(8); table(); }); b.setAttribute("aria-pressed", String(S.by === k)); return b; })), back = PL.link("", "backl", "/players?league=" + g); by.setAttribute("role", "group"); by.setAttribute("aria-label", "Show"); back.append(ico("back"), "Players"); back.addEventListener("click", e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); view("men", true); });
      fanT(d.teams); const conf = ([c, cut]) => {
        const all = d.teams.filter(t => t.conf === c).sort((a, b) => (a.rank || 99) - (b.rank || 99)), divs = [...new Set(all.map(t => t.div))].sort();
        const inside = S.by === "div" ? h("div", "tbs", ...divs.map(v => h("section", "pan tb", h("h3", null, v), ...all.filter(t => t.div === v).map((t, i) => PL.row(t, g, {k:i + 1})))))
          : h("section", "pan tb tb--race", ...all.flatMap((t, i) => [i === cut ? h("div", "cutl", el("i", "hazard"), el("span", null, g === "nba" ? "Out of the playoffs and the play in" : "Out of the playoffs")) : g === "nba" && i === 6 ? h("div", "cutl cutl--in", el("span", null, "Play in")) : null, PL.row(t, g, {k:t.rank || i + 1, small:t.fate || (i === 0 ? "Best record" : t.gb && t.gb !== "0" ? t.gb + " back" : "Tied for first")})]).filter(Boolean));
        return h("section", "cf", h("div", "hd", h("h2", null, g === "nba" ? "The " + c : c)), inside);
      };
      box.replaceChildren(h("div", "tbh", back, by), h("div", "cfs cfs--" + g + (S.by === "seed" ? " cfs--race" : ""), ...CONF[g].map(conf)));
    } catch (e) { if (mark === turn) sorry(box, e, table); }
  }

  /* ---------- putting it together ---------- */
  const view = (v, push) => { S.view = v; root.classList.toggle("pl-is-teams", v === "teams"); document.title = (v === "teams" ? PL.LG[S.g] + " standings" : "Every NFL and NBA player") + " | Exile"; $("pl-to-teams").href = "/players?view=teams&league=" + S.g; if (push){ keep(true); scrollTo(0, 0); } if (v === "teams"){ $("pl-table").replaceChildren(); table(); } else men(); };
  $("pl-to-teams").addEventListener("click", e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); view("teams", true); });
  addEventListener("popstate", () => { EX.q = new URLSearchParams(location.search); S.g = AR.league(); S.pos = EX.q.get("pos") || ""; S.q = input.value = EX.q.get("q") || ""; league(); rail(); look(); view(EX.q.get("view") === "teams" ? "teams" : "men"); });
  let ran = 0; async function men(){
    const g = S.g, mark = ++ran, late = () => mark !== ran; rail(); $("pl-lead-n").textContent = PER[g];
    PL.men(g).then(list => {
      if (late()) return; $("pl-grid").classList.remove("is-alone"); $("pl-faces").hidden = false; PL.index(g, list); fan(list); argue(list); $("pl-ten").replaceChildren(...list.slice(0, 10).map(face)); $("pl-ten").scrollLeft = 0; mine(list); bar(list); everybody(list); if (S.q) look();
      const idle = window.requestIdleCallback || (f => setTimeout(f, 700)); idle(() => PL.men(other(g)).then(m => PL.index(other(g), m)).catch(() => {}));
    }).catch(e => { if (late()) return; $("pl-ten").replaceChildren(); $("pl-faces").hidden = true; sorry($("pl-grid"), e, men); $("pl-grid").classList.add("is-alone"); });
    AR.api("leaders", {league:g}, 300e3).then(d => { if (late()) return; const cats = (d.cats || []).filter(c => c.rows && c.rows.length); $("pl-lead").hidden = !cats.length; $("pl-pods").replaceChildren(...cats.map(c => pod(c, g))); $("pl-pods").scrollLeft = 0; PL.arrows($("pl-lead").querySelector(".hd"), $("pl-pods")); }).catch(() => { if (!late()) $("pl-lead").hidden = true; });
  }
  const show = () => { const q = S.q; $("pl-to-teams").href = "/players?view=teams&league=" + S.g; if (S.view === "teams") { $("pl-table").replaceChildren(); table(); } else { const b = $("pl-bar").querySelector(".pchips"); if (b) b.scrollLeft = 0; men(); } if (q) look(); };
  AR.league(S.g); input.value = S.q; league(); if (S.q) both(); PL.stuck($("pl-bar")); view(S.view);
  addEventListener("pageshow", e => { if (e.persisted && S.view === "men") PL.men(S.g).then(mine).catch(() => {}); });      /* back from a player's page: he may have a star now */
})();
