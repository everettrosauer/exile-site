/* Penny at the knockout: a house player, for everybody who has nobody to beat yet. No page in here, so a test can run it with node.
   She picks 3 on every board too, from the board alone, so she has the same three on every phone. She is a coin: on Sundays she likes the favorites, and one of her three is always a crazy one.
     HOUSE.penny(board)                 {picks:[{l, s}], guess, wild}          wild: the line of her crazy one
     HOUSE.duel(board, mine, guess)     {me:{hits, left}, pen:{hits, left}, odds, won:"me" | "penny" | "even" | "", by:"hits" | "guess"}   won is there as soon as nothing can change it any more
     HOUSE.count(record, id, won)       the record with this board in it, never the same board twice     HOUSE.lead(record)  "You lead 3 to 1"
     HOUSE.say(kind, words, fill)       one of her lines, the same one for the same words */
(function(root){
  "use strict";
  const rng = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };      /* the kit's dice (AR.rng) */
  const mix = (list, d) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(d() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ups = l => { const L = (l.card && l.card.last) || []; return L.length < 3 ? null : L.filter(x => x.v > l.line).length / L.length; };      /* how often he went over lately */
  const sunday = b => /^nfl/.test(b.id) || new Date(Date.parse(b.first_at) - 5 * 36e5).getUTCDay() === 0;

  function penny(b){
    const d = rng("penny " + b.id), L = mix(b.lines.slice().sort((x, y) => x.id - y.id), d), out = [], put = (l, s) => { out.push({l:l.id, s}); return l.id; }, left = () => L.filter(l => !out.some(p => p.l === l.id));
    /* the crazy one: against everything he did lately */
    const mad = L.filter(l => ups(l) !== null && Math.abs(ups(l) - .5) >= .3), w = mad[0] || L.find(l => l.kind === "prop") || L[0], wild = w ? put(w, ups(w) === null ? (d() < .5 ? "a" : "b") : ups(w) > .5 ? "b" : "a") : "";
    /* the favorite, on a Sunday always */
    const fav = left().find(l => l.kind === "spread" && l.line < 0); if (fav && (sunday(b) || d() < .5)) put(fav, "a");
    /* and whoever is hot. Not three from the same hour, or her day is over in one go */
    while (out.length < 3 && left().length){ const same = out.length === 2 && new Set(out.map(p => b.lines.find(l => l.id === p.l).starts)).size === 1 && b.lines.find(l => l.id === out[0].l).starts, l = left().find(x => x.starts !== same) || left()[0], u = ups(l); put(l, l.kind === "spread" ? (d() < .6 ? "a" : "b") : u === null ? (d() < .5 ? "a" : "b") : u >= .5 ? "a" : "b"); }
    const big = b.tie && b.tie.max > 200; return {picks:out, wild, guess:big ? 211 + Math.floor(d() * 31) : 37 + Math.floor(d() * 19)};
  }

  const hit = (l, s) => !l || !l.result ? null : l.result === "void" ? .5 : l.result === s ? 1 : 0, sum = (b, ps) => { const v = ps.map(p => hit(b.lines.find(l => l.id === p.l), p.s)); return {hits:v.reduce((x, y) => x + (y || 0), 0), left:v.filter(x => x === null).length}; };
  function duel(b, mine, guess, pen){
    pen = pen || penny(b); const me = sum(b, mine), she = sum(b, pen.picks), T = b.tie && b.tie.result, no = x => x === null || x === undefined, open = b.lines.filter(l => !l.result && (mine.some(p => p.l === l.id) || pen.picks.some(p => p.l === l.id)));
    /* same hits: the closer guess takes it. Not known yet: even chances. Never known (an old board comes without it): even */
    const near = no(T) || no(guess) ? null : Math.sign(Math.abs(pen.guess - T) - Math.abs(guess - T)), sided = (ps, l) => { const p = ps.find(x => x.l === l.id); return p && p.s; };
    let odds = 0, ends = new Set();
    (function walk(i, m, p, w){
      if (i === open.length){ const r = m === p ? near : Math.sign(m - p); ends.add(r === null ? "?" : r); odds += w * (r === null || r === 0 ? .5 : r > 0 ? 1 : 0); return; }
      const l = open[i], a = Math.min(.995, Math.max(.005, l.now && !no(l.now.p) ? l.now.p : .5)), x = sided(mine, l), y = sided(pen.picks, l);
      [["a", a], ["b", 1 - a], ["void", 0]].forEach(([k, q]) => walk(i + 1, m + (x ? k === "void" ? .5 : x === k ? 1 : 0 : 0), p + (y ? k === "void" ? .5 : y === k ? 1 : 0 : 0), w * q));      /* a void one has no weight, but nothing is over while it could still happen */
    })(0, me.hits, she.hits, 1);
    const over = b.status === "final", one = ends.size === 1 ? [...ends][0] : null, won = one === null || (one === "?" && !over) ? "" : one === 1 ? "me" : one === -1 ? "penny" : "even";
    return {me, pen:she, odds, won, by:won && me.hits === she.hits && !me.left && !she.left ? "guess" : "hits"};
  }

  const clean = r => ({w:0, l:0, t:0, ids:[], ...(r && typeof r === "object" ? r : {})});
  const count = (r, id, won) => { r = clean(r); if (!won || r.ids.includes(id)) return r; return Object.assign({}, r, {w:r.w + (won === "me"), l:r.l + (won === "penny"), t:r.t + (won === "even"), ids:r.ids.concat(id).slice(-40)}); };
  const lead = r => { r = clean(r); return !(r.w + r.l + r.t) ? "" : r.w > r.l ? "You lead " + r.w + " to " + r.l : r.l > r.w ? "Penny leads " + r.l + " to " + r.w : "All even at " + r.w; };

  /* What she says. Short, cheeky, never mean. {w}: the man of her crazy pick, {n}: your name */
  const SAY = {
    first:["New here? Good. I like new.", "I'm Penny. I'm a coin. You're going down.", "Hi. I flip for everything. Even for you."],
    ready:["I closed my eyes and tapped three. You?", "{w}? Don't ask. I have a feeling.", "Heads I win, tails you lose.", "My three are in. I did not even look.", "I would swap one if I were you. I won't say which.", "Everybody laughs about {w}. Until Sunday."],
    copy:["Hey. Those are MY three.", "We picked the same three. Awkward."],
    ahead:["Losing to a coin. Say it slowly.", "I don't even know what a touchdown is.", "You're one flip away from a bad day.", "Take your time. I'm just winning here.", "Is it always this easy?"],
    behind:["Beginner's luck.", "I let you have that one.", "I'm not worried. Coins don't sweat.", "Wait for {w}. Just wait.", "Don't get used to it."],
    even:["Heads or tails now.", "Close. I like close.", "One of us is about to be loud.", "I can do this all day. I'm metal."],
    won:["Beaten by one cent. Ouch.", "Best of three? You'll need it.", "Tell your friends it was a tie. I won't.", "I'll be in your pocket if you need me."],
    lost:["Fine. You get one.", "I landed on my edge. Doesn't count.", "Best of three?", "Somebody call the vending machine. I quit.", "Good game. I hate it here."],
    tie:["Dead even. Nobody gets the cent.", "A tie? I demand a flip."],
  };
  const say = (kind, words, fill) => { const L = (SAY[kind] || SAY.ready).filter(t => !/\{(\w)\}/.test(t) || (fill && fill[/\{(\w)\}/.exec(t)[1]])), t = L[Math.floor(rng("says " + kind + " " + words)() * L.length)]; return t.replace(/\{(\w)\}/g, (_, k) => fill[k]); };
  root.HOUSE = {penny, duel, count, lead, say, SAY, hit};
})(typeof window === "undefined" ? globalThis : window);
