/* Every player as a figure: our own round headed guy in his real uniform, as tall and as heavy as he really is, in the pose of what he does. No photo, no logo, no face of anybody.
   The man is a small skeleton. Height and weight decide how long and how wide his bones are, the pose is a list of angles, and the uniform is laid over it. So everybody fits into every pose,
   two poses can be mixed (that is how he moves), and the same man always gets the same drawing.
     FIG.svg(player, {pose, lg, stand, name, size, key})   an <svg>. player: {id, t, num, pos, ht, wt, name, last}, ht as 74 or 6'2". What is missing is guessed from the position.
                                     stand: on a round stand with name on it. size under 200: the light version for lists (under 9 KB). key: another set of ids, for the same man twice in one svg
     FIG.html(player, opts)          the same as text
     FIG.pose(player, lg)            which pose is his: qb run catch spike line rush sky flex nope wag kick leap griddy, dribble shoot fade pass dunk block powder time, and for everybody stand won sad
     FIG.size(player, lg)            {ht, wt, guess} in inches and pounds
     FIG.play(node, player, opts)    he does his move once, inside the svg that is there
     FIG.image(svg, width)           a picture that stands alone, ready for drawImage
     FIG.draw(ctx, player, pose, {lg, x, y, k})   the same man on a canvas: pose a name or angles, x y where he stands, k dots for a unit. In two steps for a film: FIG.list(player, pose, {lg}) once, FIG.paint(ctx, list, {x, y, k}) as often as you like
     FIG.learn([{id, lg, name}])     a promise of the men with shirt, number, position, height and weight
     FIG.wall([{p, lg, name}], {w, h})  the wall with feet and inches, as text
     FIG.lineup([players], {title})  a canvas for the chat: up to five of them next to each other, true to scale. {id, league, name} is enough, it looks up the rest
     FIG.shelf(stars)                a promise of the wooden shelf with the men somebody follows (needs arena.js). Nobody: the empty one
   One unit is a third of an inch, for everybody. data-u on the svg is its width and height in units: give two men the same number of pixels per unit and they are true to scale.
   Needs art.js (colors, numbers). Loaded late: a page has to look right without it. */
(function(){
  "use strict";
  const NAVY = "#070D38", ICE = "#EAF0FF", W = "#FFFFFF", PI = Math.PI, R = v => Math.round(v * K4), sin = d => Math.sin(d * PI / 180), cos = d => Math.cos(d * PI / 180), mix_ = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let K4_ = null, count_ = 0, K4 = 4;      /* the grid the numbers are written on: fine for the big one, coarse for a list */
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, mix = (a, b, k) => { const p = hex(a), q = hex(b); return "#" + p.map((v, i) => Math.round(mix_(v, q[i], k)).toString(16).padStart(2, "0")).join(""); }, lum = c => { const [r, g, b] = hex(c); return (r * .3 + g * .59 + b * .11) / 255; };
  const far = (a, b) => { const p = hex(a), q = hex(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  const dark = c => mix(c, "#141F7A", lum(c) > .78 ? .27 : lum(c) > .4 ? .34 : .4), light = (c, k) => mix(c, W, k || .3);
  const hash = s => { let h = 2166136261; for (const q of String(s)) h = Math.imul(h ^ q.charCodeAt(0), 16777619) >>> 0; h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; return (h ^ h >>> 13) >>> 0; };

  /* ---------- who he is ---------- */
  const USUAL = {nfl:{QB:[75, 221], RB:[70, 214], FB:[72, 245], WR:[73, 201], TE:[77, 247], OT:[78, 316], G:[76, 316], C:[75, 304], OL:[77, 312], LS:[74, 242], DE:[76, 268], DT:[75, 307], LB:[74, 242], CB:[72, 193], S:[72, 204], DB:[72, 198], K:[72, 192], P:[74, 208]}, nba:{G:[76, 199], F:[80, 222], C:[83, 250]}};
  const inches = v => { if (typeof v === "number") return v > 40 ? v : 0; const m = String(v || "").match(/(\d)\D+(\d{1,2})?/); return m ? +m[1] * 12 + (+m[2] || 0) : 0; };
  function size(p, lg){ const u = USUAL[lg === "nba" ? "nba" : "nfl"], d = u[p.pos] || (lg === "nba" ? u.G : u.LB), h = inches(p.ht), w = parseInt(p.wt, 10) || 0; return {ht:clamp(h || d[0], 62, 94), wt:clamp(w || Math.round(d[1] * Math.pow((h || d[0]) / d[0], 2)), 130, 420), guess:!h || !w}; }

  /* the men everybody knows for one thing, by the number of their page: his pose, then l for left handed (or left footed), b for a headband, -b for never one, s for a sleeve */
  const KNOWN = {}; const know = t => t.split(",").forEach(x => { const [id, p, f = ""] = x.split(" "), k = KNOWN[id] = {p}; if (/l/.test(f)) k.l = 1; if (/b/.test(f)) k.b = !/-b/.test(f); if (/s/.test(f)) k.s = 1; });
  know("3975 shoot -b,1966 powder -b,3032977 dunk -b,3059318 fade,3112335 pass -b,3945274 fade -b,3992 dribble l-b,6442 dribble b,4278073 dribble -b,3202 fade -b,4594268 dunk -b,4279888 dunk,3064440 dunk,6606 time,5104157 block -b,3032976 block,4433255 block,4432158 block,4277961 block b,6589 flex,4277905 pass -b,4396993 pass,3934672 dribble l-b,4066259 dribble l,4065648 fade -b,3917376 dunk,4395628 dunk l-b,4432573 dunk,4432166 dribble,3136193 fade -b,3136195 shoot,3064514 dunk l,3155942 pass l,4395625 dunk l,4222252 shoot l,3195 shoot lb,6475 shoot b,6430 fade b,4431678 dribble,5041939 dunk,4871144 pass,5037871 dribble l,4278067 dunk l,3133603 dunk lb,3913174 shoot l,4066383 dunk l,4709138 shoot l,4900671 dribble l,5093267 dunk l,3907387 pass l,4600663 block,4683688 dunk,3908809 dunk,6450 fade s,6583 block,4066261 dunk,4066336 shoot,4432816 pass,4684740 dunk,4066354 shoot,4701230 dunk,4433621 dunk,3157465 shoot,2990984 shoot");
  know("3918298 leap,3916387 run,3929630 leap,4262921 griddy,4362628 griddy,4361423 rush,3122132 rush,3045282 rush,3138826 flex,3917315 run,4426348 run,4035483 griddy,4360423 qb l,4427238 qb l,4879250 qb l,16166 kick l,4039396 kick l");

  const POSE_OF = {nfl:{QB:"qb", RB:"run", FB:"spike", WR:"catch", TE:"spike", OT:"line", G:"line", C:"line", OL:"line", LS:"line", DE:"rush", DT:"sky", LB:"flex", CB:"nope", S:"wag", DB:"nope", K:"kick", P:"kick"}, nba:{G:"dribble", F:"dunk", C:"block"}};
  const poseOf = (p, lg) => { const k = KNOWN[p.id]; return lg === "man" ? "stand" : k && k.p || (lg === "nba" && p.pos === "G" && hash(p.id || p.name) % 5 < 2 ? "shoot" : lg === "nba" && p.pos === "F" && hash(p.id || p.name) % 5 < 1 ? "shoot" : POSE_OF[lg][p.pos]) || (lg === "nba" ? "dribble" : "flex"); };

  /* ---------- how he stands ---------- */
  /* Angles: 0 is down, 90 to the right, 180 up, -90 to the left. L and R are as you see him. tl: he leans, ts: his shoulders tip, tw: how far he turns to the right, y: how high he jumps,
     a: arm [upper, lower, how long the upper looks, the lower, the hand], l: leg [thigh, shin, long, long, foot], h: head [x, y, tilt] */
  const POSES = {
    stand:{tl:0, ts:0, tw:.16, h:[1, 0, 0], aL:[-16, -5, 1, 1, 0], aR:[20, 4, 1, 1, 0], lL:[-7, -2, 1, 1, 0], lR:[7, 2, 1, 1, 0], y:0, hL:"fist", hR:"fist", dL:-1, dR:1, face:"smug"},
    qb:{tl:-7, ts:-9, tw:.5, h:[4, 0, -3], aL:[-108, 158, 1, .92, 0], aR:[82, 101, .96, .92, 0], lL:[-30, -24, 1, 1, 14], lR:[40, 9, 1, 1, -8], y:0, hL:"grip", hR:"open", zL:"b", dL:1, dR:1, ball:"L", ba:18, face:"focus"},
    run:{tl:17, ts:4, tw:.45, h:[7, 1, 4], aL:[-66, 28, .95, .86, 0], aR:[84, 97, 1, .95, -88], lL:[-27, -44, 1, 1, 34], lR:[82, -8, .95, .98, -6], y:0, hL:"fist", hR:"open", zR:"b", dL:1, dR:1, ball:"L", tuck:1, ba:-30, face:"focus"},
    catch:{tl:15, ts:-10, tw:.4, h:[5, -1, 10], aL:[-74, -48, 1, .95, 0], aR:[148, 157, 1, 1, 6], lL:[-6, -14, 1, 1, 46], lR:[20, -12, 1, 1, 46], y:0, hL:"open", hR:"open", zR:"b", dL:1, dR:1, ball:"R", ba:-32, face:"wow"},
    spike:{tl:-5, ts:-8, tw:.3, h:[3, 0, -4], aL:[-150, 170, 1, 1, 0], aR:[62, 128, 1, .8, 0], lL:[-27, -10, 1, 1, 0], lR:[28, 8, 1, 1, 0], y:0, hL:"grip", hR:"fist", zL:"b", dL:-1, dR:1, ball:"L", ba:-20, face:"roar"},
    line:{tl:0, ts:0, tw:.1, h:[1, 7, 0], aL:[-56, 58, .98, .6, 0], aR:[56, -58, .98, .6, 0], lL:[-62, 8, .9, .94, 0], lR:[62, -8, .9, .94, 0], y:0, hL:"fist", hR:"fist", dL:-1, dR:1, face:"grr"},
    rush:{tl:0, ts:0, tw:.12, h:[1, -1, 0], aL:[-62, 24, 1, .95, 0], aR:[62, -24, 1, .95, 0], lL:[-28, -6, 1, 1, 0], lR:[28, 6, 1, 1, 0], y:0, hL:"fist", hR:"fist", dL:-1, dR:1, face:"roar"},
    sky:{tl:-3, ts:-7, tw:.2, h:[2, 0, -4], aL:[-44, 42, 1, .82, 0], aR:[146, 176, 1, 1, 0], lL:[-24, -6, 1, 1, 0], lR:[25, 6, 1, 1, 0], y:0, hL:"fist", hR:"point", zR:"b", dL:-1, dR:1, face:"roar"},
    flex:{tl:0, ts:0, tw:.12, h:[1, 0, 0], aL:[-98, 163, 1, .9, 0], aR:[98, -163, 1, .9, 0], lL:[-22, -5, 1, 1, 0], lR:[22, 5, 1, 1, 0], y:0, hL:"fist", hR:"fist", dL:-1, dR:1, face:"roar"},
    nope:{tl:6, ts:3, tw:.25, h:[3, 1, 5], aL:[-84, -94, 1, 1, 0], aR:[86, 95, 1, 1, 0], lL:[-36, -14, 1, 1, 8], lR:[44, -4, .96, .96, 0], y:0, hL:"open", hR:"open", dL:1, dR:1, face:"grin"},
    wag:{tl:-3, ts:-4, tw:.22, h:[2, 0, -5], aL:[-48, 48, 1, .8, 0], aR:[52, 168, 1, .92, 0], lL:[-17, -4, 1, 1, 0], lR:[18, 5, 1, 1, 0], y:0, hL:"fist", hR:"point", dL:-1, dR:1, face:"grin"},
    kick:{tl:-17, ts:6, tw:.45, h:[4, 1, 8], aL:[-72, -98, 1, 1, 0], aR:[44, 8, 1, .9, 0], lL:[-3, 4, 1, 1, 24], lR:[112, 126, 1, 1, 34], y:0, hL:"open", hR:"open", dL:1, dR:1, ball:"free", bx:44, by:-38, ba:-40, face:"wow"},
    dribble:{tl:10, ts:5, tw:.4, h:[6, 2, 2], aL:[-52, 2, 1, .95, 0], aR:[66, 124, 1, .9, 0], lL:[-50, -22, .98, 1, 12], lR:[58, 0, .96, 1, 0], y:0, hL:"push", hR:"open", dL:1, dR:1, ball:"L", low:1, face:"focus"},
    shoot:{tl:4, ts:-5, tw:.36, h:[5, 1, -4], aL:[-164, 177, 1, 1, 82], aR:[112, 166, 1, .84, 0], lL:[-7, -16, 1, 1, 48], lR:[11, -9, 1, 1, 42], y:20, hL:"open", hR:"open", zL:"b", dL:1, dR:1, ball:"free", bx:0, by:0, face:"focus"},
    fade:{tl:-11, ts:-4, tw:.36, h:[4, 1, 2], aL:[-168, 171, 1, 1, 82], aR:[112, 166, 1, .84, 0], lL:[2, -10, 1, 1, 46], lR:[52, 2, .98, 1, 14], y:18, hL:"open", hR:"open", zL:"b", dL:1, dR:1, ball:"free", bx:0, by:0, face:"focus"},
    pass:{tl:5, ts:0, tw:.3, look:-1, h:[-1, 1, 0], aL:[-50, 30, 1, .9, 0], aR:[80, 108, 1, 1, 0], lL:[-34, -12, 1, 1, 8], lR:[42, 4, 1, 1, 0], y:0, hL:"fist", hR:"open", dL:1, dR:1, ball:"R", face:"smug"},
    dunk:{tl:9, ts:-12, tw:.4, h:[6, 0, 4], aL:[-172, 168, 1, 1, 0], aR:[74, 30, 1, .94, 0], lL:[-18, -58, 1, 1, 34], lR:[78, -22, .96, 1, 26], y:46, hL:"grip", hR:"open", zL:"b", dL:1, dR:1, ball:"L", face:"roar"},
    block:{tl:-6, ts:-12, tw:.25, h:[2, 0, -8], aL:[-62, -96, 1, .95, 0], aR:[166, 177, 1, 1, 0], lL:[-16, -22, 1, 1, 40], lR:[14, 0, 1, 1, 44], y:12, hL:"open", hR:"open", zR:"b", dL:1, dR:1, ball:"R", face:"grr"},
    leap:{tl:12, ts:2, tw:.45, h:[6, 1, 2], aL:[-66, 28, .95, .86, 0], aR:[104, 122, 1, .95, 0], lL:[-46, -112, .95, .9, 30], lR:[96, 34, .9, .95, -4], y:40, hL:"fist", hR:"open", zR:"b", dL:1, dR:1, ball:"L", tuck:1, ba:-30, face:"focus"},
    griddy:{tl:-9, ts:3, tw:.3, h:[2, 0, -8], aL:[6, 34, 1, .92, 0], aR:[74, 118, 1, .9, 0], lL:[-20, -52, 1, 1, 22], lR:[34, 14, 1, 1, -26], y:0, hL:"fist", hR:"fist", dL:1, dR:1, face:"grin"},
    powder:{tl:-3, ts:0, tw:.15, h:[1, -2, -10], aL:[-142, -166, 1, 1, 0], aR:[142, 166, 1, 1, 0], lL:[-22, -6, 1, 1, 0], lR:[22, 6, 1, 1, 0], y:0, hL:"open", hR:"open", zL:"b", zR:"b", dL:-1, dR:1, face:"roar", dust:1},
    time:{tl:0, ts:0, tw:.15, h:[-1, 1, -4], aL:[-24, 88, 1, .8, 0], aR:[56, -112, 1, .72, 0], lL:[-15, -4, 1, 1, 0], lR:[16, 4, 1, 1, 0], y:0, hL:"fist", hR:"point", dL:-1, dR:1, face:"smug"},
    won:{tl:0, ts:0, tw:.12, h:[1, -1, -4], aL:[-146, -168, 1, 1, 0], aR:[146, 168, 1, 1, 0], lL:[-24, -52, .96, .96, 30], lR:[30, 2, 1, 1, 20], y:22, hL:"fist", hR:"fist", zL:"b", zR:"b", dL:1, dR:1, face:"grin"},
    sad:{tl:0, ts:0, tw:0, h:[0, 14, 4], aL:[-22, 22, .9, .9, 0], aR:[22, -22, .9, .9, 0], lL:[-34, 4, .42, .9, 0], lR:[34, -4, .42, .9, 0], y:0, hL:"fist", hR:"fist", dL:-1, dR:1, face:"sad"},
  };
  const FLAT = ["tl", "ts", "tw", "y", "drop"], LISTS = ["h", "aL", "aR", "lL", "lR"];
  /* between two poses. Angles go the short way around */
  const near = (a, b, k) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return a + d * k; };
  const blend = (a, b, k) => { const o = Object.assign({}, k < .5 ? a : b); FLAT.forEach(f => o[f] = mix_(a[f] || 0, b[f] || 0, k)); LISTS.forEach(f => o[f] = a[f].map((v, i) => f === "h" || i === 2 || i === 3 ? mix_(v, b[f][i], k) : near(v, b[f][i], k))); return o; };
  /* a left handed man is the same man in a mirror. Only his number is not */
  const flip = p => { const o = Object.assign({}, p, {tl:-p.tl, ts:-p.ts, tw:-p.tw, h:[-p.h[0], p.h[1], -p.h[2]], m:!p.m}); const t = a => [-a[0], -a[1], a[2], a[3], -a[4]]; o.aL = t(p.aR); o.aR = t(p.aL); o.lL = t(p.lR); o.lR = t(p.lL); [["h", 1], ["z", 1], ["d", -1]].forEach(([c, s]) => { const l = p[c + "L"], r = p[c + "R"]; o[c + "L"] = s < 0 ? -r : r; o[c + "R"] = s < 0 ? -l : l; }); o.ball = {L:"R", R:"L"}[p.ball] || p.ball; if (p.ba) o.ba = -p.ba; if (p.bx) o.bx = -p.bx; if (p.fx) o.fx = -p.fx; return o; };

  /* ---------- what he wears ---------- */
  /* football pants, the stripe on them, the socks, the band on the socks */
  const PANTS = {ARI:["#F4F6FF", "#A40227", "#A40227", "#FFFFFF"], ATL:["#17171B", "#A71930", "#17171B", "#A71930"], BAL:["#17171B", "#6A45D8", "#3A1D8A", "#C9A24A"], BUF:["#F4F6FF", "#D50A0A", "#0B4BC0", "#D50A0A"], CAR:["#C6CBD0", "#17171B", "#17171B", "#0085CA"], CHI:["#F4F6FF", "#13295A", "#13295A", "#F26522"], CIN:["#F4F6FF", "#17171B", "#17171B", "#FB4F14"], CLE:["#FF5A1F", "#4A2812", "#4A2812", "#FF5A1F"],
    DAL:["#B4C0CE", "#0A3166", "#0A3166", "#FFFFFF"], DEN:["#F4F6FF", "#FC5A14", "#12305E", "#FC5A14"], DET:["#B7C0C9", "#0C82C8", "#0C82C8", "#FFFFFF"], GB:["#FFB612", "#1F5A38", "#1F5A38", "#FFB612"], HOU:["#F4F6FF", "#EB1436", "#0B2B47", "#EB1436"], IND:["#F4F6FF", "#0B4C93", "#0B4C93", "#FFFFFF"], JAX:["#17171B", "#D7A22A", "#00798C", "#D7A22A"], KC:["#F4F6FF", "#D9152F", "#D9152F", "#FFB612"],
    LV:["#C3CBD3", "#17171B", "#17171B", "#C3CBD3"], LAC:["#FFC20E", "#1590DA", "#F4F6FF", "#1590DA"], LAR:["#FFD100", "#0A44B8", "#0A44B8", "#FFD100"], MIA:["#F4F6FF", "#00969F", "#00969F", "#FC5A14"], MIN:["#F4F6FF", "#57299A", "#57299A", "#FFC62F"], NE:["#0D2F63", "#D11238", "#D11238", "#FFFFFF"], NO:["#D3BC8D", "#17171B", "#17171B", "#D3BC8D"], NYG:["#F4F6FF", "#C9243F", "#C9243F", "#FFFFFF"],
    NYJ:["#F4F6FF", "#146548", "#146548", "#FFFFFF"], PHI:["#F4F6FF", "#0A5560", "#17171B", "#C3CBD3"], PIT:["#FFB612", "#17171B", "#17171B", "#FFB612"], SF:["#C4A664", "#B3121D", "#B3121D", "#FFFFFF"], SEA:["#0D2F63", "#69BE28", "#0D2F63", "#69BE28"], TB:["#7A746D", "#C4142F", "#C4142F", "#FF7A1A"], TEN:["#0F2A52", "#4495D2", "#4495D2", "#FFFFFF"], WSH:["#FFB612", "#6E1A1A", "#6E1A1A", "#FFB612"]};
  const SKINS = ["#5C78FF", "#86A0FF", "#8F6BFF", "#B49CFF", "#3FB0EA", "#C6D3FF"];
  const SHOES = [["#FFFFFF", ""], ["#17171B", "#FFFFFF"], ["", "#FFFFFF"], ["#FFFFFF", ""], ["#17171B", ""], ["#FF4F3A", "#FFFFFF"], ["#45E7A2", "#0A1440"], ["#FFD25E", "#0A1440"]];

  /* ---------- the pens ---------- */
  const P2 = p => R(p[0]) + " " + R(p[1]), lerp = (a, b, k) => [mix_(a[0], b[0], k), mix_(a[1], b[1], k)], dir = a => [sin(a), cos(a)], go = (a, d, l) => [a[0] + d[0] * l, a[1] + d[1] * l];
  /* a bone with its flesh: from a to b, w0 and w1 wide, m thicker in the middle on the one side, m2 on the other */
  function bone(a, b, w0, w1, m, m2){
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || .01, d = [dx / l, dy / l], n = [d[1], -d[0]], M = [m || 0, m2 === undefined ? m || 0 : m2];      /* n is to the right of somebody who looks up the page along the bone, turned: s = 1 is that side */
    const half = (t, s) => mix_(w0, w1, t) / 2 + 4 * M[s > 0 ? 0 : 1] * t * (1 - t), at = (t, s) => { const c = lerp(a, b, t), h = half(t, s) * s; return [c[0] + n[0] * h, c[1] + n[1] * h]; };
    const ctl = s => { const c = lerp(a, b, .5), h = ((w0 + w1) / 4 + 2 * M[s > 0 ? 0 : 1]) * s; return [c[0] + n[0] * h, c[1] + n[1] * h]; }, sh = n[0] * .5 + n[1] * .86 > 0 ? 1 : -1, r0 = R(w0 / 2), r1 = R(w1 / 2);
    const side = k => { const c = lerp(a, b, .5), h = ((w0 + w1) / 4 + 2 * M[sh > 0 ? 0 : 1]) * sh * k; return [c[0] + n[0] * h, c[1] + n[1] * h]; };
    return {a, b, d, n, l, at, half, sh, d_:"M" + P2(at(0, 1)) + "Q" + P2(ctl(1)) + " " + P2(at(1, 1)) + "A" + r1 + " " + r1 + " 0 0 1 " + P2(at(1, -1)) + "Q" + P2(ctl(-1)) + " " + P2(at(0, -1)) + "A" + r0 + " " + r0 + " 0 0 1 " + P2(at(0, 1)) + "Z",
      /* the side that is away from the light */
      shade:(t0, t1, k) => { t0 = t0 || 0; t1 = t1 === undefined ? 1 : t1; k = k || .3; const e = (t, q) => at(t, sh * q), m_ = (t0 + t1) / 2; return "M" + P2(e(t0, 1)) + "Q" + P2(e(m_, 1.06)) + " " + P2(e(t1, 1)) + "L" + P2(e(t1, k)) + "Q" + P2(e(m_, k * .8)) + " " + P2(e(t0, k)) + "Z"; },
      lit:(t0, t1) => "M" + P2(at(t0, -sh * .62)) + "Q" + P2(at((t0 + t1) / 2, -sh * .7)) + " " + P2(at(t1, -sh * .62)),
      /* a stripe around him */
      band:(t0, t1, cv, s0, s1) => { cv = cv === undefined ? .16 : cv; s0 = s0 === undefined ? -1 : s0; s1 = s1 === undefined ? 1 : s1; const w = half((t0 + t1) / 2, 1) * 2 * cv, q = t => { const c = at(t, (s0 + s1) / 2); return [c[0] + d[0] * w, c[1] + d[1] * w]; }; return "M" + P2(at(t0, s0)) + "Q" + P2(q(t0)) + " " + P2(at(t0, s1)) + "L" + P2(at(t1, s1)) + "Q" + P2(q(t1)) + " " + P2(at(t1, s0)) + "Z"; },
      poly:l => "M" + l.map(q => P2(at(q[0], q[1]))).join("L") + "Z"};
  }
  /* a soft line through points, closed. A point with a third value is a corner */
  function loop(p){
    const n = p.length; let d = "M" + P2(p[0]); for (let i = 0; i < n; i++){ const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n], k = .17; if (b[2] && c[2]) d += "L" + P2(c); else d += "C" + P2(b[2] ? b : [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k]) + " " + P2(c[2] ? c : [c[0] - (e[0] - b[0]) * k, c[1] - (e[1] - b[1]) * k]) + " " + P2(c); } return d + "Z";
  }
  /* a small drawing (absolute corners only) set down somewhere, turned, bigger, in a mirror */
  const set = (d, x, y, a, s, sx) => { const c = cos(a || 0), z = sin(a || 0); s = s || 1; sx = sx || 1; return d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (q, u, v) => { u = u * s * sx; v = v * s; return R(x + u * c - v * z) + " " + R(y + u * z + v * c); }); };
  const path = (d, f, more) => d ? '<path d="' + d + '" fill="' + f + '"' + (more ? " " + more : "") + "/>" : "", line = (d, c, w, more) => d ? '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + R(w) + '"' + (more ? " " + more : "") + "/>" : "";
  const disc = (x, y, r) => { const q = "A" + R(r) + " " + R(r) + " 0 0 1 "; return "M" + R(x - r) + " " + R(y) + q + R(x) + " " + R(y - r) + q + R(x + r) + " " + R(y) + q + R(x) + " " + R(y + r) + q + R(x - r) + " " + R(y) + "Z"; };

  /* hands, made for a wrist at 0 0 with the arm coming from above: the fingers point down (y grows). The thumb is on the right */
  const HAND = {
    fist:["M-7.5 -3C-10.5 1 -11.5 8 -9 12.500C-6 17 5 17.5 8.5 13.500C11.5 9.5 11 1 7.5 -3Z", "M8.5 2.500C4 2 -0.5 4 -1 7.500C-0.5 10.5 5 10 9.5 9M-5 16L-5 11.500M0 17L0 12.5"],
    open:["M-6.5 -3C-9 2 -11 7 -10.5 11L-13.5 22C-14 26.5 -8.5 28 -7 23.500L-4.5 17L-4 28C-3.5 32 2 32 2 28L2 17.500L5.5 26.500C7.5 30 12 28 11 24L8 12.500C11 14 15 13.5 17.5 10.500C19.5 7 15.5 4.5 12.5 6.500C10 7 8.5 3 6.5 -3Z", "M-4.5 17L-3.5 12M2 17.500L2 12.5"],
    point:["M-7 -3C-10 1 -10.5 7 -9 11.500C-7 15.5 -3 16 -1.5 14L-1.5 27C-1.5 31.5 5 31.5 5 27L6 13C9.5 11 10.5 2 7 -3Z", "M8 3C4 3 -3 4 -3 7.500C-2.5 10.5 3 10 6 9.500M-5 15L-5 11.5"],
    push:["M-7 -3C-11 1 -15 5 -15 9C-15 13 -9 13 -5 11.500L6 11.500C11 12.5 15.5 11.5 15 7.500C14 3 10 0 7 -3Z", "M-6 11L-5 7M0 11.500L0 7.500M6 11.500L5 7.5"],
    grip:["M-7 -3C-10 1 -11 6 -9.5 9C-7 12.5 7 12.5 9.5 9C11 6 10 1 7 -3Z", ""],
  };
  const SHOE = "M-8.5 -8C-11 -2 -12.5 3 -12 9L27.5 9C28 3.5 24 0.5 18 -1C12.5 -2.5 8.5 -5 7.5 -9Z", SOLE = "M-12.5 6.500L27.5 6.500C29.5 9.5 29 13 26 13L-10 13C-13.5 13 -14 9 -12.5 6.500Z", LACE = "M8.5 -4L5 -0.500M12.5 -1.800L9 1.700M16.5 -0.600L13.5 2.7";

  /* the ball: long for football, round for basketball */
  const PIG = "M-21 0C-14 -12.5 14 -12.5 21 0C14 12.5 -14 12.5 -21 0Z";
  function ball(x, y, a, round, k){
    k = k || 1; if (!round) return {o:set(PIG, x, y, a, k), f:"#A2592A", t:path(set("M-20 2C-13 11.5 13 11.5 20 2C12 6 -12 6 -20 2Z", x, y, a, k), "#6E3512") + line(set("M-12.5 -7.500L-12.5 7.500M12.5 -7.500L12.5 7.5", x, y, a, k), W, 2.6) + line(set("M-6.5 -3.500L6.5 -3.500M-4 -6L-4 -1M0 -6L0 -1M4 -6L4 -1", x, y, a, k), W, 1.8)};
    const r = 16.5 * k; return {o:disc(x, y, r), f:"#F58233", t:path(set("M-13 10C-4 16 11 13 15.5 -5C18 6 11 17.5 -1 16.500C-6 16 -10 14 -13 10Z", x, y, 0, k), "#C4531A") + line(set("M-16 -3C-6 2 8 2 16 -4M2 -16.500C-4 -6 -4 6 2 16.500M-11 -12C-4 -5 -4 5 -10 13M12 -11C6 -4 7 6 13 10", x, y, a || 0, k), "#5B2206", 1.9) + path(set("M-11 -7C-9 -11 -5 -13.5 -1 -13.500C-5 -11 -8 -8 -9 -4C-10 -3 -12 -4 -11 -7Z", x, y, 0, k), "#FFC79A")};
  }

  /* ---------- his body ---------- */
  function body(p, lg){
    const s = size(p, lg), H = s.ht * 3, b = clamp((703 * s.wt / (s.ht * s.ht) - 21) / 19, 0, 1.12), nfl = lg !== "nba", big = nfl && /^(OT|G|C|OL|LS|DT)$/.test(p.pos) ? 1 : 0, belly = big ? b : b * .45;      /* the heavy men of the line are barrels, everybody else carries it in the shoulders */
    const head = nfl ? 30 : 27.5, T = (nfl ? 70 : 67) + (H - 225) * .1, up = nfl ? head * 1.78 + 1 : head * 2, shoe = .86 + .26 * b + (H - 225) * .0036, foot = 12, leg = H - T - up - foot * shoe, arm = 67 * (1 + 1.45 * (H / 225 - 1)), q = Math.pow(H / 225, .6);
    return {H, b, belly, nfl, big, head, T, th:leg * .5, sn:leg * .5, ua:arm * .5, fa:arm * .5, foot, q,
      sh:nfl ? H * (.128 + .092 * b) : H * (.098 + .088 * b), ch:nfl ? H * (.105 + .085 * b) : H * (.088 + .082 * b), wa:nfl ? H * (.088 + .075 * b + .035 * belly) : H * (.079 + .088 * b), hi:nfl ? H * (.092 + .075 * b) : H * (.086 + .074 * b),
      wt:H * (.075 + .083 * b), wk:H * (.056 + .054 * b), wc:H * (.05 + .062 * b), wn:H * (.036 + .03 * b), wu:H * (.054 + .058 * b), we:H * (.044 + .042 * b), wf:H * (.05 + .046 * b), wr:H * (.036 + .026 * b), hand:.92 + .3 * b + (H - 225) * .0025, shoe, s};
  }

  /* ---------- the drawing ---------- */
  function html(p, o){
    o = o || {}; const lg = o.lg || p.lg || (p.league || "nfl"), nba = lg !== "nfl", tee = lg === "man", c = tee ? Object.assign({}, window.ART.team("", "nba"), {c1:"#F4F6FF", c2:"#8EA4FF", c3:"#8EA4FF", n:"#2437C9", o:"", chest:"", cut:"", neck:"round"}) : window.ART.team(p.t || "", lg), known = KNOWN[p.id] || {}, name = o.pose || poseOf(p, lg), seed = hash(o.seed || p.id || p.name || p.last || "" + p.t + p.num), B = body(p, lg), bit = (n, k) => (seed >>> n) % k;
    let P = o.at || POSES[name] || POSES.stand; if (!!known.l !== !!o.mirror && !o.at) P = flip(P); const m = P.m ? -1 : 1, big = !o.size || o.size >= 200; K4 = big ? 4 : 2;
    const skin = tee ? "#A9BAFF" : SKINS.slice().sort((a, b) => (hash(a + seed) % 97) - (hash(b + seed) % 97)).find(x => far(x, c.c1) > 95 && (nba || far(x, c.h) > 60)) || SKINS[5];
    const kit = tee ? {pants:"#3B4FB8", stripe:"#3B4FB8", sock:"#3B4FB8", sockband:"#3B4FB8"} : nba ? {shorts:c.c1, sock:[W, "#17171B", W, c.c1][bit(3, 4)], sockband:c.c2 === W ? c.c3 : c.c2} : (x => ({pants:x[0], stripe:x[1], sock:x[2], sockband:x[3]}))(PANTS[c.k] || ["#F4F6FF", c.c1, c.c1, W]);
    let shoe = SHOES[bit(7, SHOES.length)]; shoe = [shoe[0] || c.c1, shoe[1] || (c.c2 === shoe[0] ? c.c1 : c.c2)];
    const gl = !nba && /^(WR|RB|TE|CB|S|DB|DE|DT|LB|OT|G|C|OL|FB)$/.test(p.pos || "") ? [W, "#17171B", c.c2 === W ? c.c1 : c.c2, W][bit(11, 4)] : "", has = tee ? {head:0} : {sleeve:nba && (known.s || bit(5, 4) === 0), wrist:bit(9, 3) === 0, head:nba && (known.b || (known.b === undefined && bit(13, 4) === 0)), towel:!nba && /^(QB|WR|RB|CB|C)$/.test(p.pos || "") && bit(15, 3) === 0, visor:!nba && /^(RB|WR|CB|S|LB)$/.test(p.pos || "") && bit(17, 3) === 0, high:bit(19, 3) === 0, knee:nba && bit(21, 5) === 0, tights:nba && bit(23, 5) === 0};
    const hipT = P.hl === undefined ? P.tl * .35 : P.hl, upv = [sin(P.tl), -cos(P.tl)], sa = P.tl + P.ts, ax = [cos(sa), sin(sa)], hx = [cos(hipT), sin(hipT)], tw = P.tw || 0;

    /* where everything is: from the hip up and down, then he is put on the ground */
    const hip = [0, 0], C = go(hip, upv, B.T), sw = B.sh * (B.nfl ? .74 : .86), SL = go(C, ax, -sw * (1 - Math.max(0, -tw) * .22)), SR = go(C, ax, sw * (1 - Math.max(0, tw) * .22));
    const arm = (S, a) => { const E = go(S, dir(a[0]), B.ua * a[2]), H = go(E, dir(a[1]), B.fa * a[3]); return {S, E, H, a}; }, AL = arm(SL, P.aL), AR = arm(SR, P.aR);
    const gap = B.hi * .5, leg = (s, a) => { const J = go(hip, hx, s * gap), k = go(J, dir(a[0]), B.th * a[2]), n = go(k, dir(a[1]), B.sn * a[3]); return {J, K:k, N:n, a}; }, LL = leg(-1, P.lL), LR = leg(1, P.lR);
    const sole = (l, d) => Math.max(...[[-12, 13], [27, 13], [27, 7]].map(q => { const f = B.shoe * B.foot / 13, a = l.a[4] * d; return l.N[1] + (q[0] * d * f) * sin(a) + q[1] * f * cos(a); })), low = Math.max(sole(LL, P.dL), sole(LR, P.dR));
    const sit = name === "sad", base = -low - (P.y || 0), off = P.at0 ? P.at0.slice() : [-(sit ? 0 : (LL.N[0] + LR.N[0]) / 2 * ((P.y || 0) > 8 ? .3 : .62)), base], mv = q => { q[0] += off[0]; q[1] += off[1]; }; [hip, C, SL, SR, AL.E, AL.H, AR.E, AR.H, LL.J, LL.K, LL.N, LR.J, LR.K, LR.N].forEach(mv);

    const O = [], sil = [], out = (d, f, sd, more) => ({d:[].concat(d), f, sd:sd || "", more:more || ""});
    /* a shape is written down once and used three times: for the light line around him, for the dark one, and for itself. The names come from who he is, so two of the same man on a page mean the same thing */
    const uid = o.frame ? "fz" + (count_++).toString(36) + "_" : "f" + hash([p.id, p.name, p.t, p.num, p.pos, B.s.ht, B.s.wt, name, o.key || "", o.mirror ? 1 : 0, o.eye || 0, big ? 1 : 0].join("|")).toString(36), defs = [], lay = []; let n_ = 0;
    const name_ = () => uid + (n_++).toString(36), shape = (d, k) => { sil.push(d); return '<path id="' + k + '" d="' + d + '"/>'; }, keep = d => { const k = name_(); defs.push(shape(d, k)); lay.push(k); return k; }, use = (k, more) => '<use href="#' + k + '"' + (more || "") + "/>", LN = ' fill="' + NAVY + '" stroke="' + NAVY + '" stroke-width="' + R(4.4) + '"';
    /* a layer: first the dark line around all of its pieces, then the pieces, so what belongs together grows together */
    const put = list => { const L = name_(), ks = list.map(name_); lay.push(L); defs.push('<g id="' + L + '">' + list.map((l, i) => shape(l.d.join(""), ks[i])).join("") + "</g>"); O.push(use(L, LN) + list.map((l, i) => use(ks[i], ' fill="' + l.f + '"') + (l.sd ? path(l.sd, dark(l.f)) : "") + l.more).join("")); };
    const putBall = b => { const k = keep(b.o); O.push(use(k, LN) + use(k, ' fill="' + b.f + '"') + b.t); };

    /* the legs */
    const drawLeg = (l, d, back) => {
      const inn = l === LL ? 1 : -1, th = bone(l.J, l.K, B.wt, B.wk, B.wt * .05), sn = bone(l.K, l.N, B.wk * .94, B.wn, B.wc * .16), sock = nba ? (has.high ? .42 : .66) : .3, f = B.shoe * B.foot / 13, a = l.a[4] * d, sh = z => set(z, l.N[0], l.N[1], a, f, d);
      const legs = nba && !tee ? [out([sn.d_], has.tights ? "#17171B" : skin, sn.shade(0, 1)), out([bone(sn.at(sock, 0), l.N, sn.half(sock, 1) * 2 + 1.6, B.wn + 2.4, B.wc * .05).d_], has.tights ? "#17171B" : kit.sock)] : [out([sn.d_], kit.sock, sn.shade(0, 1), path(sn.band(.46, .56) + sn.band(.66, .72), kit.sockband))];
      const fl = d * (d === inn ? 1 : 1), shoeL = [out(sh(SHOE), shoe[0], sh("M-12 9L27.5 9C28 5.5 26 3 23 1.500C18 5 -2 5.5 -12 4Z"), (big ? line(sh(LACE), shoe[1], 1.7) : "") + path(sh("M-8.5 -8C-10.5 -3 -11.5 1 -12 5L-7 5L-3 -8.500Z"), shoe[1])), out(sh(SOLE), lum(shoe[0]) > .85 ? "#D9E1FF" : W)];
      put(legs.concat(shoeL)); return {th, sn, fl};
    };
    const pants = () => {      /* football: tight, over the knee, with a stripe down the side */
      const t = [LL, LR].map((l, i) => { const s = i ? 1 : -1, th = bone(l.J, l.K, B.wt, B.wk * 1.04, B.wt * .06), kn = bone(l.K, lerp(l.K, l.N, tee ? .84 : .2), B.wk * 1.04, B.wk * (tee ? .86 : .98)), o_ = th.n[0] * s > 0 ? 1 : -1; return {l, th, kn, o_, s}; });
      const hipPath = loop([[...tp(-1, .9)], [...tp(0, .88)], [...tp(1, .9)], [LR.J[0] + B.wt * .42, LR.J[1]], [(LL.J[0] + LR.J[0]) / 2, (LL.J[1] + LR.J[1]) / 2 + B.wt * .5], [LL.J[0] - B.wt * .42, LL.J[1]]]);
      const col = kit.pants, sd = t.map(x => x.th.shade(.05, 1, .35) + x.kn.shade(0, 1, .35)).join(""), str = t.map(x => x.th.band(.02, 1, 0, x.o_ * .5, x.o_ * .82)).join("");
      put([out([hipPath].concat(t.map(x => x.th.d_ + x.kn.d_)), col, sd, path(str, kit.stripe) + line("M" + P2([(LL.J[0] + LR.J[0]) / 2, (LL.J[1] + LR.J[1]) / 2 + B.wt * .5]) + "L" + P2([(LL.J[0] + LR.J[0]) / 2 - tw * 3, hip[1] - 2]), dark(dark(col)), 1.8, 'stroke-linecap="round"') + t.map(x => !big ? "" : path(x.th.poly([[.84, -.5], [.8, .1], [.86, .55], [1.02, .5], [1.08, 0], [1.02, -.5]]), light(col, lum(col) < .3 ? .16 : .4))).join(""))]);
    };
    const shorts = () => {      /* basketball: loose, down to the knee, the trim goes around */
      const t = [LL, LR].map((l, i) => { const s = i ? 1 : -1, end = lerp(l.J, l.K, .8).map((c, j) => c + (j ? 0 : (P.sway || 0) * 1.5)), th = bone(l.J, end, B.wt * 1.16, B.wt * 1.42, 0), o_ = th.n[0] * s > 0 ? 1 : -1; return {l, th, o_, s, d:"M" + P2(th.at(0, 1)) + "L" + P2(th.at(1, 1)) + "Q" + P2(go(th.at(1, 0), th.d, B.wt * .22)) + " " + P2(th.at(1, -1)) + "L" + P2(th.at(0, -1)) + "Z"}; });
      const mid = [(LL.J[0] + LR.J[0]) / 2, (LL.J[1] + LR.J[1]) / 2], hipPath = loop([[...tp(-1.02, .86)], [...tp(0, .84)], [...tp(1.02, .86)], [LR.J[0] + B.wt * .56, LR.J[1] + 2], [mid[0], mid[1] + B.wt * .72], [LL.J[0] - B.wt * .56, LL.J[1] + 2]]), side = c.cut !== "classic" && c.cut !== "ring" && c.cut !== "hoops";
      put([out([hipPath].concat(t.map(x => x.d)), c.c1, t.map(x => x.th.shade(.1, .99, .3)).join(""), (side ? path(t.map(x => x.th.band(0, 1, 0, x.o_ * .46, x.o_)).join(""), c.c2) + line(t.map(x => "M" + P2(x.th.at(0, x.o_ * .42)) + "L" + P2(x.th.at(1, x.o_ * .42))).join(""), c.c3, 1.6) : "") + path(t.map(x => x.th.band(.88, 1, .16)).join(""), c.c2 === c.c1 ? c.c3 : c.c2) + line("M" + P2([mid[0], mid[1] + B.wt * .72]) + "L" + P2([mid[0] - tw * 3, hip[1]]), dark(dark(c.c1)), 1.8, 'stroke-linecap="round"'))]);
    };

    /* the shirt. u goes from his one side (-1) to the other (1), v from the neck (0) to the hip (1). He turns: the middle of his chest moves over */
    const WID = nba ? [[0, B.sh * .8], [.16, B.sh * .84], [.34, B.ch], [.62, B.wa * 1.04], [.84, B.wa], [1, B.hi]] : [[0, B.sh * .84], [.12, B.sh], [.34, B.ch * 1.02], [.64, B.wa * (1.02 + .1 * B.belly)], [.86, B.wa * (1 + .04 * B.belly)], [1, B.hi]];
    const wide = v => { v = clamp(v, 0, 1); let i = 0; while (i < WID.length - 2 && v > WID[i + 1][0]) i++; const k = (v - WID[i][0]) / (WID[i + 1][0] - WID[i][0]); return mix_(WID[i][1], WID[i + 1][1], k * k * (3 - 2 * k)) * (1 + (P.jig || 0) * Math.sin(v * PI)); };      /* jig: his belly, a moment after he landed */
    function tp(u, v){ const th = mix_(sa, hipT, clamp(v, 0, 1)), q = lerp(C, hip, v), bow = Math.sin(clamp(v, 0, 1) * PI) * P.tl * .1, z = (u + tw * .3 * (1 - u * u)) * wide(v); return [q[0] + bow + cos(th) * z + (P.sway || 0) * v * v, q[1] + sin(th) * z]; }
    const uv = (l, shut) => { const r = []; l.forEach((q, i) => { r.push(tp(q[0], q[1])); const n = l[(i + 1) % l.length]; if (i === l.length - 1 && !shut) return; const s = Math.max(1, Math.round(Math.hypot((n[0] - q[0]) * .6, n[1] - q[1]) / .2)); for (let j = 1; j < s; j++) r.push(tp(mix_(q[0], n[0], j / s), mix_(q[1], n[1], j / s))); }); return "M" + r.map(P2).join("L") + (shut ? "Z" : ""); }, duo = l => uv(l, 1) + uv(l.map(q => [-q[0], q[1]]), 1), duoL = l => uv(l) + uv(l.map(q => [-q[0], q[1]]));
    const number = () => {
      const n = String(p.num === undefined || p.num === null ? "" : p.num); if (!n) return ""; const ring = nba && c.cut === "ring", v0 = nba ? (big && c.chest ? .33 : .24) : .24, v1 = nba ? .8 : .8, h = (v1 - v0) * B.T, w = wide(.5) * (n.length > 1 ? 1.34 : .8), d = window.ART.word(n, 0, 0, h, w, (x, y) => { const v = v0 + y / B.T, q = tp(x / wide(v), v); return [R(q[0]), R(q[1])]; }, 9);
      if (!c.o && Math.abs(lum(c.n) - lum(c.c1)) > .3) return path(d, c.n); return '<path d="' + d + '" fill="' + c.n + '" stroke="' + (c.o || NAVY) + '" stroke-width="' + R(4.2) + '" paint-order="stroke"/>';
    };
    const shirt = () => {
      if (nba){
        const hem = [[...tp(1.05, .96)], [...tp(.5, 1)], [...tp(0, 1.01)], [...tp(-.5, 1)], [...tp(-1.05, .96)]], d = loop([[...tp(-.5, -.03), 1], [...tp(-.3, -.03), 1], [...tp(-.2, .1)], [...tp(0, c.neck === "vee" ? .17 : .13)], [...tp(.2, .1)], [...tp(.3, -.03), 1], [...tp(.5, -.03), 1], [...tp(.6, .14)], [...tp(.98, .3), 1], [...tp(1, .6)], hem[0], hem[1], hem[2], hem[3], hem[4], [...tp(-1, .6)], [...tp(-.98, .3), 1], [...tp(-.6, .14)]]);
        const sk = bone(lerp(SL, C, .1), lerp(SR, C, .1), B.wu * 1.1, B.wu * 1.1); put([out([sk.d_, bone(C, go(C, upv, 16), B.wu * 1.25, B.wu * 1.05).d_], skin, sk.shade(0, 1, .2))]);
        const X = {panel:() => path(duo([[1, .32], [.66, .5], [.62, .96], [1, .96]]), c.c2) + line(duoL([[.66, .5], [.62, .96]]), c.c3, 1.8), stars:() => path(duo([[1, .32], [.66, .5], [.62, .96], [1, .96]]), c.c2) + path([.5, .64, .78, .9].map(v => { const a = tp(.82, v), b = tp(-.82, v); return disc(a[0], a[1], 2.1) + disc(b[0], b[1], 2.1); }).join(""), c.c3), blade:() => path(duo([[1, .32], [.7, .55], [.78, .74], [.5, .97], [1, .97]]), c.c2) + line(duoL([[1, .32], [.7, .55], [.78, .74], [.5, .97]]), c.c3, 1.8), curve:() => path(duo([[1, .32], [.72, .55], [.6, .75], [.25, .98], [1, .97]]), c.c2) + line(duoL([[.95, .33], [.72, .55], [.6, .75], [.25, .98]]), c.c3, 1.8),
          rail:() => line(duoL([[.74, .28], [.72, .97]]), c.c2, 3.2) + line(duoL([[.88, .32], [.87, .97]]), c.c3, 1.8), pin:() => line([-.6, -.4, -.2, 0, .2, .4, .6].map(u => uv([[u, .1], [u, .97]])).join(""), c.c3, .9, 'opacity=".6"') + path(duo([[1, .32], [.8, .45], [.8, .97], [1, .97]]), c.c2), yoke:() => path(uv([[-.52, 0], [-.3, 0], [0, .14], [.3, 0], [.52, 0], [.62, .15], [.8, .24], [0, .34], [-.8, .24], [-.62, .15]], 1), c.c2) + line(uv([[-.8, .25], [0, .35], [.8, .25]]), c.c3, 1.8) + path(duo([[1, .32], [.82, .5], [.82, .97], [1, .97]]), c.c2), sash:() => path(uv([[-1, .74], [.8, .22], [1, .34], [1, .42], [-1, .97]], 1), c.c2) + line(uv([[-1, .74], [.8, .22]]) + uv([[-1, .97], [1, .42]]), c.c3, 2),
          chevron:() => path(uv([[-1, .72], [0, .42], [1, .72], [1, .92], [0, .62], [-1, .92]], 1), c.c2) + line(uv([[-1, .72], [0, .42], [1, .72]]) + uv([[-1, .92], [0, .62], [1, .92]]), c.c3, 1.6), hoops:() => path(uv([[-1, .4], [1, .4], [1, .74], [-1, .74]], 1), c.c2) + line(uv([[-1, .38], [1, .38]]) + uv([[-1, .76], [1, .76]]), c.c3, 2.6), peaks:() => path(uv([[-1, .82], [-.6, .7], [-.35, .8], [0, .68], [.35, .8], [.6, .7], [1, .82], [1, .97], [-1, .97]], 1), c.c2) + path(uv([[-1, .92], [-.7, .84], [-.3, .92], [.1, .84], [.5, .92], [.8, .85], [1, .91], [1, .97], [-1, .97]], 1), c.c3), burst:() => path([-1, -.62, -.28, .06, .42, .8].map(u => uv([[0, 1.05], [u, .56], [Math.min(1, u + .2), .56]], 1)).join(""), c.c2) + path(uv([[-.5, .99], [-.32, .84], [0, .78], [.32, .84], [.5, .99]], 1), c.c3),
          pines:() => path([-.78, -.36, .06, .5, .86].map((u, i) => uv([[u, .68 + (i % 2) * .05], [u + .2, .97], [u - .2, .97]], 1)).join(""), "#0B1F45") + path([-.58, -.14, .28, .7].map(u => uv([[u, .78], [u + .17, .97], [u - .17, .97]], 1)).join(""), c.c3), ring:() => { const q = tp(0, .55); return line(disc(q[0], q[1], wide(.5) * .78), c.c2, 2.4); }}[c.cut];
        put([out([d], c.c1, uv([[1.02, .3], [1.02, .97], [.55, .98], [.72, .6], [.62, .34]], 1), (X ? X() : "") + path(uv([[1, .3], [1, .97], [.72, .98], [.84, .6], [.8, .32]], 1), NAVY, 'opacity=".2"') + line(duoL([[.5, 0], [.6, .14], [.94, .3]]) + uv([[-.3, -.02], [-.2, .1], [0, c.neck === "vee" ? .17 : .13], [.2, .1], [.3, -.02]]), c.c2 === c.c1 ? c.c3 : c.c2, 3.4) + number() + (big && c.chest ? path(window.ART.word(c.chest, 0, 0, B.T * .1, wide(.25) * 1.25, (x, y) => { const v = .19 + y / B.T, q = tp(x / wide(v), v); return [R(q[0]), R(q[1])]; }, 13), c.n) : ""))]);
        return;
      }
      /* football: pads under it, wide and round on top */
      const d = loop([[...tp(-.36, -.06)], [...tp(0, .02)], [...tp(.36, -.06)], [...tp(.8, -.045)], [...tp(1.05, .1)], [...tp(1.02, .26)], [...tp(1, .5)], [...tp(1, .8)], [...tp(1, .95), 1], [...tp(0, 1), 1], [...tp(-1, .95), 1], [...tp(-1, .8)], [...tp(-1, .5)], [...tp(-1.02, .26)], [...tp(-1.05, .1)], [...tp(-.8, -.045)]]), side = c.cut === "side" ? path(duo([[1, .3], [.7, .5], [.66, .95], [1, .95]]), c.c2) + line(duoL([[.7, .5], [.66, .95]]), c.c3, 1.7) : "";
      put([out([d], c.c1, uv([[1.02, .24], [1, .5], [1, .95], [.5, .98], [.7, .6], [.62, .28]], 1), side + (side ? path(uv([[1, .3], [1, .95], [.74, .97], [.86, .6]], 1), NAVY, 'opacity=".2"') : "") + path(uv([[-1, .9], [0, .96], [1, .9], [1, .99], [0, 1.03], [-1, .99]], 1), lum(kit.pants) > .4 ? "#17171B" : c.c2) + number())]);
    };

    /* the arms */
    const drawArm = (A, left, z) => {
      const hand = left ? P.hL : P.hR, out_ = left ? -1 : 1, up = bone(A.S, A.E, B.wu * 1.04, B.we, B.wu * .06), lo = bone(A.E, A.H, B.we, B.wr, B.wf * .1), k = B.hand, shoot = left === (m > 0), sl = has.sleeve && shoot ? (lum(c.c1) < .2 ? W : c.c2 === W ? "#17171B" : c.c2) : "", col = sl || skin, hc = gl || skin, L = [];
      const ha = -(A.a[1]) + (A.a[4] || 0), thumb = out_ * (hand === "push" ? 1 : -1), H = z_ => set(z_, A.H[0], A.H[1], ha, k, thumb), hd = HAND[hand] || HAND.fist;
      L.push(out([up.d_, lo.d_], col, up.shade(0, 1) + lo.shade(0, 1), (has.wrist || (known.w && 1)) && !sl ? path(lo.band(.72, .94), nba ? c.c2 === c.c1 ? c.c3 : c.c2 : W) : ""));
      const h_ = out([H(hd[0])], hc, "", hd[1] && big ? line(H(hd[1]), lum(hc) < .2 ? "#5A6488" : dark(dark(hc)), 1.7, 'stroke-linecap="round" stroke-linejoin="round"') : "");
      const b = P.ball === (left ? "L" : "R") ? theBall(A, ha, k, hand) : null;
      if (b && !b.over){ put(L); b.draw(); put([h_]); } else { put(L.concat([h_])); if (b) b.draw(); }
      if (!nba || tee) sleeve(A, up, out_);
    };
    const theBall = (A, ha, k, hand) => { const d = dir(A.a[1]), tuck = P.tuck, q = P.low ? [A.H[0], Math.min(-17.5, A.H[1] + 24 * k + (P.drop || 0))] : tuck ? go(lerp(A.H, A.E, .3), [d[1], -d[0]], (d[1] * m > 0 ? 1 : 1) * 12) : go(A.H, d, nba ? 23 * k : hand === "open" ? 25 * k : 13 * k), b = ball(q[0], q[1], P.ba || 0, nba, nba ? 1.08 : 1.06); return {over:!tuck && !P.low && hand === "open", draw:() => putBall(b)}; };
    const sleeve = (A, up, out_) => {      /* the short sleeve over the pads, with the stripes of the club */
      const t = clamp(.6 / (A.a[2] || 1), .5, .9), e = lerp(A.S, A.E, t), s = bone(A.S, e, B.wu * 1.62, B.wu * 1.42, B.wu * .06), d = "M" + P2(s.at(0, 1)) + "L" + P2(s.at(1, 1)) + "Q" + P2(go(s.at(1, 0), s.d, B.wu * .2)) + " " + P2(s.at(1, -1)) + "L" + P2(s.at(0, -1)) + "A" + R(B.wu * .81) + " " + R(B.wu * .81) + " 0 0 1 " + P2(s.at(0, 1)) + "Z", b = (t0, t1, col) => path(s.band(t0, t1, .14), col), o_ = s.n[0] * out_ > 0 ? 1 : -1;
      const X = {band:() => b(.5, .86, c.c2) + b(.62, .74, c.c3), band3:() => b(.4, .54, c.c2) + b(.54, .68, c.c3) + b(.68, .82, c.c2), tri:() => b(.36, .46, c.c2) + b(.56, .66, c.c2) + b(.76, .86, c.c2), cuff:() => b(.78, 1, c.c2) + b(.66, .72, c.c3), side:() => b(.8, 1, c.c2), loop:() => path(s.band(-.2, 1, 0, -.62, -.14), c.c2) + path(s.band(-.2, 1, 0, .14, .62), c.c2) + path(s.band(-.2, 1, 0, -.12, .12), c.c3), strings:() => line([-.7, -.35, 0, .35, .7].map(q => "M" + P2(s.at(-.2, q)) + "L" + P2(s.at(.8, q))).join(""), c.c2, 1.6) + b(.82, 1, c.c2), tiger:() => path(s.poly([[.02, -1], [.12, .2], [.24, -1]]) + s.poly([[.34, 1], [.44, -.3], [.56, 1]]) + s.poly([[.62, -1], [.74, .3], [.86, -1]]) + s.poly([[-.1, 1], [.04, .1], [.14, 1]]), c.c2),
        zig:() => path(s.poly([[-.2, .3], [.42, -.52], [.4, -.02], [.96, -.3], [.44, .5], [.48, .04]]), c.c2) + line(s.poly([[-.2, .3], [.42, -.52], [.4, -.02], [.96, -.3], [.44, .5], [.48, .04]]), c.c3, 1.2), summit:() => path(s.poly([[.62, -1], [.42, -.5], [.66, 0], [.4, .5], [.62, 1], [.86, 1], [.66, .5], [.9, 0], [.68, -.5], [.86, -1]]), c.c2), horn:() => path(s.poly([[.98, o_ * .95], [.5, o_ * 1], [.05, o_ * .8], [-.2, o_ * .1], [-.05, -o_ * .6], [.2, -o_ * .2], [.45, o_ * .2], [.98, o_ * .35]]), c.c2)}[c.cut];
      put([out([d], c.c1, s.shade(0, 1, .3), (X ? X() : "") + path(s.shade(0, 1, .55), NAVY, 'opacity=".16"') + line("M" + P2(s.at(1, 1)) + "Q" + P2(go(s.at(1, 0), s.d, B.wu * .2)) + " " + P2(s.at(1, -1)), NAVY, 1.4))]);
    };

    /* the head */
    const drawHead = () => {
      const r = B.head, n = go(C, upv, nba ? r : r * .78), x = n[0] + P.h[0], y = n[1] + P.h[1], t = (P.h[2] || 0) + P.tl * .5, f = (tw < 0 || (tw === 0 && m < 0) ? -1 : 1) * (P.look || 1), at = ' transform="translate(' + R(x) + " " + R(y) + ") rotate(" + Math.round(t) + ") scale(" + (f * K4 * r / 30).toFixed(2) + " " + (K4 * r / 30).toFixed(2) + ')"';
      keep(disc(x, y, r + (nba ? 0 : 1))); O.push('<g class="fig__h"' + at + ">" + (nba ? face(P.face, skin, o.eye || 0, has.head ? (lum(c.c1) > .75 ? c.c2 : bit(25, 2) ? W : c.c1) : "") : helmet(c, skin, P.face, has.visor && !o.eye, name_(), o.eye || 0)) + "</g>");
    };

    const near_ = P.near || (P.lR[0] > 40 && P.dL === P.dR && P.dR > 0 ? "R" : P.lL[0] < -40 && P.dL === P.dR && P.dL < 0 ? "L" : m > 0 ? "R" : "L");
    if (P.zL === "b") drawArm(AL, true); if (P.zR === "b") drawArm(AR, false);
    if (near_ === "R"){ drawLeg(LL, P.dL); drawLeg(LR, P.dR); } else { drawLeg(LR, P.dR); drawLeg(LL, P.dL); }
    (nba && !tee ? shorts : pants)(); shirt(); if (has.towel){ const q = tp(m * -.45, 1.0), s = B.H / 225, hipT = -(P.tow || 0) * 2.5 + (P.hl === undefined ? P.tl * .35 : P.hl); put([out([set("M-6 -3L6 -3L7.5 24L2 26L-7 23Z", q[0], q[1], -hipT * .4, s)], W, set("M2 -3L6 -3L7.5 24L2 26Z", q[0], q[1], -hipT * .4, s))]); }
    const arms = () => { if (P.zL !== "b") drawArm(AL, true); if (P.zR !== "b") drawArm(AR, false); }; if (!P.over) arms(); drawHead(); if (P.over) arms();
    if (P.ball === "legs"){ const q = [(LL.N[0] + LR.N[0]) / 2 - m * 4, -17.5], b = ball(q[0], q[1], 0, 1, 1.08); putBall(b); }
    if (P.ball === "air") putBall(ball(P.fx, P.fy, P.ba || 0, nba, 1.08));
    if (P.ball === "free"){ let q = nba ? go((m > 0 ? AL : AR).H, [m * .52, -.85], 58) : go((m > 0 ? LR : LL).N, [m, 0], 0); q = [q[0] + (P.bx || 0), q[1] + (P.by || 0)]; putBall(ball(q[0], q[1], P.ba || 0, nba, 1.08)); }

    if (sit){ const t = [hip[0], hip[1]], b = (x0, x1, y0, y1, r) => "M" + P2([x0, y0]) + "L" + P2([x1, y0]) + "L" + P2([x1, y1]) + "L" + P2([x0, y1]) + "Z"; O.unshift((k => use(k, LN) + use(k, ' fill="#9AA8E8"') + path(b(-72, 72, t[1] + 12, t[1] + 17), "#6F7FD0"))(keep(b(-72, 72, t[1] + 4, t[1] + 17))), (k => use(k, LN) + use(k, ' fill="#4C5CB4"'))(keep(b(-60, -50, t[1] + 17, 0) + b(50, 60, t[1] + 17, 0)))); }
    if (P.dust){ const q = [AL.H, AR.H].map((h, i) => [[-13, -16, 10], [3, -30, 15], [19, -18, 11], [30, -34, 8], [12, -52, 7], [-6, -46, 5]].map(z => disc(h[0] + (i ? 1 : -1) * z[0], h[1] + z[1] - 12, z[2])).join("")).join(""); O.push(path(q, W, 'opacity=".86"')); sil.push(q); }

    /* how much room he takes */
    let x0 = 1e9, x1 = -1e9, y0 = 1e9; sil.join("").replace(/A\d+ \d+ 0 \d \d /g, " ").replace(/(-?\d+) (-?\d+)/g, (q, a, b) => { x0 = Math.min(x0, +a); x1 = Math.max(x1, +a); y0 = Math.min(y0, +b); return ""; });
    const pad = R(8); let S0 = "", S1 = "", floor = R(10); const half = Math.round(Math.max(R(66), Math.min(R(92), Math.max(-x0, x1) * .8)));
    if (o.stand){ const st = plinth(half, c, o.name === undefined ? "" : o.name, (P.y || 0) > 8); S0 = st[0]; S1 = st[1]; floor = R(45); x0 = Math.min(x0, -half - R(3)); x1 = Math.max(x1, half + R(3)); }
    K4_ = {L:AL.H, R:AR.H, foot:(m > 0 ? LR : LL).N, m};
    if (o.frame){ const all = name_(); return S0 + '<g class="fig__m"><defs>' + defs.join("") + '<g id="' + all + '">' + lay.map(k => use(k)).join("") + '</g></defs><g stroke-linejoin="round">' + (o.cut === false ? "" : use(all, ' fill="' + ICE + '" stroke="' + ICE + '" stroke-width="' + R(12) + '"')) + use(all, ' fill="' + NAVY + '" stroke="' + NAVY + '" stroke-width="' + R(7) + '"') + O.join("") + "</g></g>" + S1; }
    const X0 = x0 - pad, Y0 = y0 - pad, w = x1 - x0 + 2 * pad, h = floor - Y0, all = name_(), us = lay.map(k => use(k)).join("");
    return '<svg xmlns="http://www.w3.org/2000/svg" class="fig" viewBox="0 0 ' + w + " " + h + '" data-u="' + Math.round(w / K4) + " " + Math.round(h / K4) + " " + Math.round(-X0 / K4) + '" style="--fu:' + (w / K4).toFixed(1) + ";--fv:" + (h / K4).toFixed(1) + '" aria-hidden="true" focusable="false"><g transform="translate(' + -X0 + " " + -Y0 + ')">' + S0 + '<g class="fig__m"><defs>' + defs.join("") + '<g id="' + all + '">' + us + "</g></defs>"
      + '<g stroke-linejoin="round">' + (o.cut === false ? "" : use(all, ' fill="' + ICE + '" stroke="' + ICE + '" stroke-width="' + R(12) + '"')) + use(all, ' fill="' + NAVY + '" stroke="' + NAVY + '" stroke-width="' + R(7) + '"') + O.join("") + "</g></g>" + S1 + "</g></svg>";
  }

  /* the round thing he stands on, his name on the front of it */
  function plinth(rx, c, name, up){
    const ry = rx * .2, h = R(17), y = R(1), d = "M" + -rx + " " + y + "A" + rx + " " + ry + " 0 0 1 " + rx + " " + y + "V" + (y + h) + "A" + rx + " " + ry + " 0 0 1 " + -rx + " " + (y + h) + "Z", top = '<ellipse cx="0" cy="' + y + '" rx="', c1 = lum(c.c1) < .1 ? "#2A2F45" : c.c1;
    const g = '<path d="' + d + '" fill="' + ICE + '" stroke="' + ICE + '" stroke-width="' + R(12) + '" stroke-linejoin="round"/><path d="' + d + '" fill="' + dark(c1) + '" stroke="' + NAVY + '" stroke-width="' + R(7) + '" stroke-linejoin="round"/>' + top + rx + '" ry="' + ry + '" fill="' + c1 + '"/>' + top + rx * .9 + '" ry="' + ry * .86 + '" fill="none" stroke="' + (c.c2 === c.c1 ? c.c3 : c.c2) + '" stroke-width="' + R(2) + '"/>' + top + rx * .62 + '" ry="' + ry * .6 + '" fill="' + NAVY + '" opacity=".34"/>';
    const t = name ? path(window.ART.word(name, 0, 0, 10.5, rx / K4 * 1.5, (a, b) => { const q = a / (rx / K4); return [Math.round(a * K4), Math.round(y + ry * Math.sqrt(Math.max(0, 1 - q * q)) + (b + 3.4) * K4)]; }, 12), W) : "";
    return [g, t];
  }

  /* a helmet, turned a little to the right. 60 wide */
  function helmet(c, skin, mood, visor, id, eye_){
    const h = c.h, m = c.m === c.h && lum(c.m) < .12 ? "#4A5064" : c.m, s1 = c.s1 === "tiger" ? "" : c.s1, SH = "M-2 -31C17 -32 30 -20 31 -3C32 6 31 14 28 21C25 27 18 29 10 29L-8 29C-14 29 -17 27 -20 23C-27 17 -32 8 -32 -2C-32 -19 -20 -31 -2 -31Z", OP = "M-10 -7C2 -13 20 -13 30.5 -7C32 2 31 12 28 20C25 26 18 28 10 28L2 28C-4 27 -8 22 -9 14C-10 6 -11 0 -10 -7Z";
    const eye = (x, r) => '<ellipse cx="' + x + '" cy="2" rx="' + r + '" ry="6.6" fill="#fff"/><circle cx="' + (x + 1.8) + '" cy="' + (3 + eye_ * 2.4) + '" r="2.9" fill="' + NAVY + '"/>';
    return '<path d="' + SH + '" fill="' + h + '" stroke="' + NAVY + '" stroke-width="2.2"/>' + (c.s1 === "tiger" ? '<path d="M-30 -10C-24 -14 -20 -8 -14 -12C-18 -4 -26 -4 -31 -4ZM-22 -23C-14 -24 -12 -16 -4 -18C-10 -11 -20 -14 -25 -18ZM-30 4C-24 2 -20 7 -13 4C-18 11 -25 11 -28 10ZM2 -31C6 -26 4 -20 10 -16C2 -17 -4 -24 -4 -31ZM15 -28C17 -23 15 -19 20 -14C13 -16 9 -23 9 -30Z" fill="#17171B"/>' : "") + (s1 ? '<path d="M12.5 -11C10 -20 4 -27 -5 -31" fill="none" stroke="' + (c.s2 || s1) + '" stroke-width="10"/><path d="M12.5 -11C10 -20 4 -27 -5 -31" fill="none" stroke="' + s1 + '" stroke-width="5.4"/>' : "")
      + '<path d="M-32 -2C-32 8 -27 17 -20 23C-17 27 -14 29 -8 29L2 28C-4 27 -8 22 -9 14C-16 13 -27 8 -32 -2Z" fill="' + NAVY + '" opacity=".24"/><path d="M-26 -9C-24 -19 -15 -26 -5 -27.500C-13 -22 -19 -15 -21 -6C-22 -3 -27 -4 -26 -9Z" fill="#fff" opacity="' + (lum(h) > .8 ? .9 : .5) + '"/><circle cx="-19" cy="8" r="2.8" fill="' + NAVY + '" opacity=".55"/>'
      + '<path d="' + OP + '" fill="#0A1138"/><path d="M-6 -4C6 -9 21 -9 28 -4C29 6 27 13 23 18C18 21 8 21 2 17C-4 12 -7 4 -6 -4Z" fill="' + mix(skin, "#0A1138", .3) + '"/>'
      + (visor ? '<path d="M-8 -6C4 -11 21 -11 30 -6C30 1 29 6 28 9C18 12 4 12 -7 9Z" fill="#0A1138"/><path d="M-3 -5C5 -8 14 -9 20 -8L12 9L2 9Z" fill="#6E8BFF" opacity=".8"/><path d="M24 -7L27 -6L22 9L18 9.500Z" fill="#6E8BFF" opacity=".5"/>' : (mood === "sleep" ? '<path d="M0 2Q6 8 12 2M16 2Q21 7.5 26 2" fill="none" stroke="' + W + '" stroke-width="3.4" stroke-linecap="round"/>' : eye(6, 5.2) + eye(20.5, 4.5)) + (mood === "wow" || mood === "sleep" ? "" : '<path d="M-2 -7.500L12 -3.500M29 -7.500L17.5 -3.5" stroke="#0A1138" stroke-width="4.4" stroke-linecap="round"/>'))
      + '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="' + NAVY + '" stroke-width="7"><path id="' + id + '" d="M-11 9C4 14 24 14 34 8M-8.5 18.5C4 24 24 24 32.5 17M12 12.5L13 29M34 8C35.5 15 33 23 27 28C20 32 8 32 1 28.5L-8.5 18.5L-11 9"/></g><use href="#' + id + '" stroke="' + m + '" stroke-width="3.4"/></g>';
  }
  /* the round guy himself */
  function face(mood, skin, eye_, band){
    const lid = {focus:"M-6 -13L7 -10.500M27 -14L17 -11", grr:"M-7 -14L8 -8M28 -14L16 -8", roar:"M-7 -14L8 -9M28 -14L16 -9", smug:"M-6 -12L7 -12M15 -13L26 -15", grin:"M-6 -14Q1 -18 7 -14M15 -15Q21 -18 27 -14", wow:"M-6 -16Q1 -20 7 -16M15 -16Q21 -20 27 -16", sad:"M-7 -9L6 -14M27 -9L16 -14"}[mood] || "", mouth = {focus:"M4 12Q13 17 21 10", smug:"M3 13Q12 18 21 10", sad:"M4 17Q11 10 19 16", sleep:"M8 13Q12 17 17 12"}[mood];
    const open = {roar:"M0 9C6 12 17 12 23 8C24 18 19 24 12 24C5 24 0 18 0 9Z", grr:"M2 11C8 9 16 9 22 10.500C23 16 20 19.5 12 19.500C4 19.5 1 16 2 11Z", grin:"M-1 9C6 13 17 13 24 8C22 18 17 21 11 21C5 21 0 17 -1 9Z", wow:"M7 11C9 8.5 15 8.5 17 11C19 15 16 20 12 20C8 20 5 15 7 11Z"}[mood], eye = (x, r) => '<ellipse cx="' + x + '" cy="-1" rx="' + r + '" ry="7.6" fill="#fff"/><circle cx="' + (x + (mood === "sad" ? 0 : 1.8)) + '" cy="' + (mood === "sad" ? 2.5 : .4 + eye_ * 3) + '" r="3.5" fill="' + NAVY + '"/><circle cx="' + (x + .4) + '" cy="' + (-1.6 + eye_ * 2.6) + '" r="1.2" fill="#fff"/>';
    return '<circle r="30" fill="' + skin + '"/><path d="M14 -26.500C26 -19 32 -5 28 10C22 27 2 34 -14 26.500C6 27 22 12 21 -6C20.5 -14 18 -21 14 -26.500Z" fill="' + dark(skin) + '" opacity=".75"/><path d="M-24 -7C-22 -17 -14 -24 -4 -25.500C-12 -20 -17 -14 -19 -5C-20 -2 -25 -2 -24 -7Z" fill="#fff" opacity=".55"/>' + (band ? '<path d="M-29.5 -7C-16 -16 14 -18 29 -9L26 -17C12 -26 -12 -25 -26 -15Z" fill="' + band + '" stroke="' + NAVY + '" stroke-width="2.2" stroke-linejoin="round"/>' : "")
      + (mood === "sleep" ? '<path d="M-5 -1Q2 6 9 -1M15 -1Q20.5 5.5 26 -1" fill="none" stroke="' + NAVY + '" stroke-width="3.6" stroke-linecap="round"/>' : eye(2, 5.8) + eye(20, 5)) + (lid && !band ? '<path d="' + lid + '" fill="none" stroke="' + NAVY + '" stroke-width="3.6" stroke-linecap="round"/>' : lid && band ? '<path d="' + lid + '" fill="none" stroke="' + NAVY + '" stroke-width="3" stroke-linecap="round"/>' : "") + (mouth ? '<path d="' + mouth + '" fill="none" stroke="' + NAVY + '" stroke-width="3.4" stroke-linecap="round"/>' : "") + (open ? '<path d="' + open + '" fill="' + NAVY + '"/>' + (mood === "wow" ? "" : mood === "grr" ? '<path d="M4 12.500C9 11 15 11 20.5 12L20 15.500L4.5 15.500Z" fill="#fff"/>' : '<path d="M3 11.500C8 13.5 16 13.5 21 10.800L20.5 14.500C15 16 9 16 3.8 14.500Z" fill="#fff"/><path d="M7 21C9 17.5 15 17.5 17 20.500C14 23 10 23 7 21Z" fill="#FF7A6B"/>') : "") + '<circle r="30" fill="none" stroke="' + NAVY + '" stroke-width="2.2"/>';
  }

  /* the same line in fewer letters: every step counts from the last one */
  const NEED = {M:2, L:2, Q:4, C:6, A:7}, tight = d => { let x = 0, y = 0, sx = 0, sy = 0, o = ""; for (const q of d.match(/[MLQCAVZ][^MLQCAVZ]*/g) || []){ const k = q[0], v = q.length > 1 ? q.slice(1).trim().split(/[ ,]+/).map(Number) : []; if (k === "Z"){ o += "z"; x = sx; y = sy; continue; } if (k === "V"){ o += "v" + (v[0] - y); y = v[0]; continue; } const n = NEED[k]; for (let i = 0; i < v.length; i += n){ const g = v.slice(i, i + n), r = k === "A" ? [g[0], g[1], g[2], g[3], g[4], g[5] - x, g[6] - y] : g.map((a, j) => a - (j % 2 ? y : x)); if (k === "M" && !i) sx = g[0], sy = g[1]; x = g[n - 2]; y = g[n - 1]; o += (i && k !== "M" ? (r[0] < 0 ? "" : " ") : k === "M" && i ? "l" : k.toLowerCase()) + r.map((a, j) => (j && a >= 0 ? " " : "") + a).join(""); } } return o; };
  const small = t => t.replace(/ d="([^".]+)"/g, (q, d) => ' d="' + tight(d) + '"');

  /* ---------- his move ---------- */
  /* What happens when somebody taps him: [the second it is reached, what is different from his pose]. b: a ball that flies: from, until, how far, how high the bow is */
  const MOVES = {
    qb:{k:[[0], [.2, {tl:-14, aL:[-122, 146, 1, .9, 0], aR:[96, 112, 1, .95, 0], lR:[56, -4, 1, 1, -14]}], [.33, {tl:8, ts:8, aL:[96, 92, 1, 1, 0], aR:[20, -50, 1, .8, 0], hL:"open", hR:"fist", ball:0}], [.85, {tl:11, ts:10, aL:[70, 58, 1, 1, 0], aR:[10, -60, 1, .8, 0], hL:"open", hR:"fist", ball:0}], [1.25]], b:["L", .33, .95, 420, -60, 90]},
    run:{k:[[0], [.13, {lL:[64, -30, .95, .98, 0], lR:[-30, -84, 1, 1, 30], y:10}], [.27, {y:2}], [.4, {lL:[64, -30, .95, .98, 0], lR:[-30, -84, 1, 1, 30], y:10}], [.54, {y:2}], [.67, {lL:[64, -30, .95, .98, 0], lR:[-30, -84, 1, 1, 30], y:10}], [.82]]},
    leap:{k:[[0], [.18, {y:0, tl:20, lL:[-34, -60, 1, 1, 20], lR:[60, -20, 1, 1, 0]}], [.5, {y:84}], [.72, {y:78}], [1]]},
    catch:{k:[[0], [.2, {y:0, tl:4, aL:[-40, 30, 1, .9, 0], aR:[40, -40, 1, .9, 0], lL:[-38, 24, 1, 1, 0], lR:[44, -24, 1, 1, 0], ball:0}], [.48, {y:56, ball:0}], [.56, {y:58}], [.9, {y:0}], [1]], b:[[-330, -330], .12, .56, 0, 0, 40, "R"]},
    spike:{k:[[0], [.18, {tl:-14, aL:[-164, -172, 1, 1, 0]}], [.3, {tl:12, aL:[30, 24, 1, 1, 0], aR:[88, 120, 1, .9, 0], hL:"open", ball:0}], [.8, {tl:4, aL:[60, 130, 1, .9, 0], aR:[88, 150, 1, .9, 0], hL:"fist", ball:0}], [1.15]], b:["L", .28, .42, 26, 200, 0, "", [150, -330]]},
    line:{k:[[0], [.14, {lL:[-70, 14, .9, .9, 0], lR:[70, -14, .9, .9, 0]}], [.28, {tl:3, aL:[-78, -90, 1, 1, 0], aR:[78, 90, 1, 1, 0], hL:"open", hR:"open"}], [.5, {tl:-3, aL:[-78, -90, 1, 1, 0], aR:[78, 90, 1, 1, 0], hL:"open", hR:"open"}], [.75]]},
    rush:{k:[[0], [.14, {aL:[-96, -150, 1, 1, 0], aR:[96, 150, 1, 1, 0], y:0}], [.3, {y:16}], [.42, {y:0}], [.56, {aL:[-96, -150, 1, 1, 0], aR:[96, 150, 1, 1, 0]}], [.74]]},
    sky:{k:[[0], [.16, {aR:[120, 172, 1, .9, 0], y:0}], [.32, {y:12}], [.46, {aR:[120, 172, 1, .9, 0]}], [.62, {y:12}], [.78]]},
    flex:{k:[[0], [.16, {aL:[-60, -150, 1, .9, 0], aR:[60, 150, 1, .9, 0]}], [.34, {y:9}], [.5, {aL:[-60, -150, 1, .9, 0], aR:[60, 150, 1, .9, 0]}], [.68, {y:9}], [.84]]},
    nope:{k:[[0], [.15, {aL:[-20, 62, 1, .9, 0], aR:[20, -62, 1, .9, 0]}], [.32], [.47, {aL:[-20, 62, 1, .9, 0], aR:[20, -62, 1, .9, 0]}], [.64]]},
    wag:{k:[[0], [.13, {aR:[52, 196, 1, .92, 0], h:[-1, 0, -9]}], [.26, {aR:[52, 146, 1, .92, 0], h:[4, 0, 0]}], [.39, {aR:[52, 196, 1, .92, 0], h:[-1, 0, -9]}], [.52, {aR:[52, 146, 1, .92, 0], h:[4, 0, 0]}], [.7]]},
    kick:{k:[[0], [.2, {tl:6, lR:[-52, -104, 1, 1, 20], aR:[90, 100, 1, 1, 0], ball:"air", fx:26, fy:-13}], [.31, {tl:-4, lR:[24, 30, 1, 1, 20], ball:"air", fx:26, fy:-13}], [.42, {ball:0}], [.8, {lR:[128, 142, 1, 1, 34], ball:0}], [1.2]], b:[[26, -13], .31, .95, 300, -420, 30]},
    griddy:{k:[[0], [.15, {tl:-6, aL:[-60, -30, 1, .9, 0], aR:[-14, -50, 1, .9, 0], lL:[-34, -14, 1, 1, -26], lR:[20, 52, 1, 1, 22]}], [.3], [.45, {tl:-6, aL:[-60, -30, 1, .9, 0], aR:[-14, -50, 1, .9, 0], lL:[-34, -14, 1, 1, -26], lR:[20, 52, 1, 1, 22]}], [.6], [.75, {tl:-6, aL:[-60, -30, 1, .9, 0], aR:[-14, -50, 1, .9, 0], lL:[-34, -14, 1, 1, -26], lR:[20, 52, 1, 1, 22]}], [.92]]},
    dribble:{k:[[0], [.14, {drop:90, aL:[-48, -6, 1, 1, 0]}], [.28], [.42, {drop:90, aL:[-48, -6, 1, 1, 0]}], [.56], [.7, {drop:90, aL:[-48, -6, 1, 1, 0]}], [.85]]},
    shoot:{k:[[0], [.24, {y:0, tl:0, aL:[-34, 128, 1, .9, 0], aR:[52, -140, 1, .9, 0], lL:[-34, 18, 1, 1, 0], lR:[38, -18, 1, 1, 0], hL:"grip", ball:"L"}], [.46, {y:34, ball:0}], [.95, {y:0, ball:0, lL:[-9, -4, 1, 1, 0], lR:[12, 2, 1, 1, 0]}], [1.3]], b:["L", .46, 1.15, 270, -40, 150]},
    dunk:{k:[[0], [.2, {y:0, tl:14, aL:[-20, 60, 1, .9, 0], aR:[50, 90, 1, .9, 0], lL:[-46, 14, 1, 1, 0], lR:[48, -30, 1, 1, 0]}], [.5, {y:92, aL:[-176, 172, 1, 1, 0]}], [.62, {y:92, aL:[128, 74, 1, 1, 0], hL:"open", ball:0}], [.9, {y:60, aL:[150, 120, 1, 1, 0], hL:"open", ball:0}], [1.25]], b:["L", .6, .82, 26, 260, 0]},
    block:{k:[[0], [.2, {y:0, aL:[-60, -40, 1, .9, 0], aR:[70, 150, 1, .9, 0], lL:[-34, 18, 1, 1, 0], lR:[38, -18, 1, 1, 0], ball:0}], [.44, {y:44, ball:0}], [.56, {y:44, aR:[140, 96, 1, 1, 0], ball:0}], [.86, {y:0, ball:0}], [1.05]], b:[[60, -430], .1, .46, 0, 0, 0, "R", [430, -260]]},
    powder:{k:[[0], [.25, {aL:[-30, 70, 1, .8, 0], aR:[30, -70, 1, .8, 0], h:[1, 4, 6], dust:0, hL:"fist", hR:"fist"}], [.42, {aL:[-30, 82, 1, .7, 0], aR:[30, -82, 1, .7, 0], h:[1, 4, 6], dust:0, hL:"fist", hR:"fist"}], [.66]]},
    time:{k:[[0], [.12, {aR:[56, -100, 1, .82, 0]}], [.24], [.36, {aR:[56, -100, 1, .82, 0]}], [.48], [.6, {aR:[56, -100, 1, .82, 0]}], [.74]]},
    pass:{k:[[0], [.2, {tl:-8, aR:[20, -70, 1, .8, 0]}], [.34, {hR:"open", ball:0}], [.8, {ball:0}], [1.05]], b:["R", .32, .7, 380, -20, 30]},
    won:{k:[[0], [.16, {y:0, aL:[-60, -140, 1, .9, 0], aR:[60, 140, 1, .9, 0], lL:[-30, 14, 1, 1, 0], lR:[34, -14, 1, 1, 0]}], [.36, {y:46}], [.56, {y:0, lL:[-24, 8, 1, 1, 0], lR:[26, -8, 1, 1, 0]}], [.76, {y:46}], [1]]},
    stand:{k:[[0], [.16, {lL:[-24, 14, 1, 1, 0], lR:[24, -14, 1, 1, 0]}], [.34, {y:26, aL:[-130, -160, 1, 1, 0], aR:[130, 160, 1, 1, 0]}], [.54, {lL:[-16, 8, 1, 1, 0], lR:[16, -8, 1, 1, 0]}], [.7]]},
    sad:{k:[[0], [.3, {h:[-3, 15, -6]}], [.6, {h:[3, 15, 8]}], [.9]]},
  };
  MOVES.fade = MOVES.shoot;
  const busy = new WeakMap();
  /* one picture of the move, t seconds in. The whole thing is only a function of the time */
  function frame(p, o, t){
    const lg = o.lg || p.lg || "nfl", name = o.pose || poseOf(p, lg), M = MOVES[name] || MOVES.stand, K = M.k, base = POSES[name], left = (KNOWN[p.id] || {}).l, at = i => Object.assign({}, base, K[i][1]); let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
    const u = clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1), e = u * u * (3 - 2 * u), P = blend(at(i), at(i + 1), e), a = at(i), b = at(i + 1); P.ball = u < 1 ? a.ball : b.ball; if (P.ball === "free" && b.ball !== "free") P.ball = b.ball; if (P.ball === "air" && b.ball === "air") P.fx = mix_(a.ball === "air" ? a.fx : b.fx, b.fx, e), P.fy = mix_(a.ball === "air" ? a.fy : b.fy, b.fy, e);
    const B = M.b; if (B && t >= B[1] && t <= B[2] + (B[7] ? .5 : 0)){
      const from = z => { if (typeof z !== "string") return z; const T = Object.assign({}, POSES[name], (K.find(q => q[0] >= (z === B[0] ? B[1] : B[2]) - .02) || K[0])[1]), k = K4_; html(p, Object.assign({}, o, {frame:1, at:T})); const g = K4_[z]; K4_ = k; return [g[0], g[1] - (z === "R" || lg === "nba" ? 24 : 10)]; };
      const A = from(B[0]), Z = B[6] ? from(B[6]) : [A[0] + B[3], A[1] + B[4]]; let k = clamp((t - B[1]) / (B[2] - B[1]), 0, 1), q = [mix_(A[0], Z[0], k), mix_(A[1], Z[1], k) - 4 * k * (1 - k) * B[5]]; if (!B[6] && !(B[7]) && B[4] > 150) q[1] = Math.min(q[1], lg === "nba" ? -17 : -12);
      if (B[7] && t > B[2]){ k = clamp((t - B[2]) / .5, 0, 1); const g0 = B[6] ? Z : [Z[0], Math.min(Z[1], -14)]; q = [mix_(g0[0], g0[0] + B[7][0], k), mix_(g0[1], B[7][1], k)]; } else if (B[7] && !B[6]) q[1] = Math.min(q[1], -14);
      P.ball = "air"; P.fx = q[0]; P.fy = q[1]; P.ba = (P.ba || 0) + t * 700; if (B[6] && !B[7] && k >= 1) P.ball = base.ball; }
    return html(p, Object.assign({}, o, {frame:1, at:left ? flip(P) : P, pose:name}));
  }
  const last_ = (p, o) => { const M = MOVES[o.pose || poseOf(p, o.lg || p.lg || "nfl")] || MOVES.stand; return M.k[M.k.length - 1][0]; };
  function play(svg, p, o){
    o = o || {}; const g = svg && svg.firstElementChild; if (!g || busy.has(svg)) return Promise.resolve(false); if (window.AR && AR.CALM ? AR.CALM.matches : matchMedia("(prefers-reduced-motion:reduce)").matches) return Promise.resolve(false);
    const rest = g.innerHTML, end = last_(p, o); busy.set(svg, 1); svg.style.overflow = "visible";
    return new Promise(ok => { let t0 = 0, had = -1; const step = now => { if (!t0) t0 = now; const t = (now - t0) / 1000; if (t >= end || !svg.isConnected){ g.innerHTML = rest; busy.delete(svg); ok(true); return; } if (t - had > .026){ had = t; g.innerHTML = frame(p, o, t); } requestAnimationFrame(step); }; requestAnimationFrame(step); });
  }

  /* ---------- the same man on a canvas, thirty times a second ---------- */
  /* list(): what html() writes for one picture is read back as a short list of shapes and colors. So the svg and the canvas are one man, and how he looks stands in one place only.
     A dance that repeats keeps its lists: after the first round only paint() is left to do. What never moves in itself (helmet, face) is made once */
  const KEPT = new Map(), keep_ = (k, make) => { let v = KEPT.get(k); if (!v){ if (KEPT.size > 500) KEPT.clear(); KEPT.set(k, v = make()); } return v; }, TAG = /<(\/?)([a-z]+)([^>]*?)(\/?)>/g, ATT = /([\w-]+)="([^"]*)"/g;
  function list(p, P, o){
    const t = html(p, Object.assign({}, o, {frame:1, at:P})), ids = new Map(), out = [], st = [{f:NAVY, s:"", w:1, c:"butt", j:"miter", o:1, m:null}]; let inDefs = false, G = null; TAG.lastIndex = 0;
    for (let q; (q = TAG.exec(t));){
      const [, end, tag, raw, self] = q; if (end){ if (tag === "defs") inDefs = false; else if (tag === "g"){ if (inDefs){ if (G) ids.set(G.id, G.d.join("")); G = null; } else st.pop(); } continue; }
      const a = {}; raw.replace(ATT, (z, k, v) => { a[k] = v; return ""; });
      if (tag === "defs"){ inDefs = true; continue; } if (inDefs){ if (tag === "g") G = {id:a.id, d:[]}; else { const d = tag === "use" ? ids.get(a.href.slice(1)) || "" : a.d; if (a.id) ids.set(a.id, d); if (G) G.d.push(d); } continue; }
      const z = Object.assign({}, st[st.length - 1]); if (a.fill) z.f = a.fill === "none" ? "" : a.fill; if (a.stroke) z.s = a.stroke; if (a["stroke-width"]) z.w = +a["stroke-width"]; if (a["stroke-linecap"]) z.c = a["stroke-linecap"]; if (a["stroke-linejoin"]) z.j = a["stroke-linejoin"]; if (a.opacity) z.o = z.o * a.opacity; z.b = !!a["paint-order"]; if (a.transform) z.m = a.transform.match(/-?[\d.]+/g).map(Number);
      if (tag === "g"){ if (!self) st.push(z); continue; } let d = a.d || ""; if (tag === "use") d = ids.get(a.href.slice(1)) || ""; else if (a.id) ids.set(a.id, d);
      const n = k => +a[k] || 0; z.p = tag === "circle" || tag === "ellipse" ? keep_(raw, () => { const c = new Path2D(); c.ellipse(n("cx"), n("cy"), n("r") || n("rx"), n("r") || n("ry"), 0, 0, PI * 2); return c; }) : z.m ? keep_(d, () => new Path2D(d)) : new Path2D(d); out.push(z);
    }
    out.q = K4; return out;
  }
  /* o: {x, y} where his feet are on the canvas, k dots for one unit, a: how much of him can be seen */
  function paint(ctx, L, o){
    const k = (o.k || 1) / L.q; ctx.save(); ctx.translate(o.x || 0, o.y || 0); if (o.r) ctx.rotate(o.r); ctx.scale(k * (o.sx || 1), k * (o.sy || 1)); ctx.miterLimit = 4; let m = null; const a = o.a === undefined ? 1 : o.a;
    for (const z of L){ if (z.m !== m){ if (m) ctx.restore(); m = z.m; if (m){ ctx.save(); ctx.translate(m[0], m[1]); ctx.rotate(m[2] * PI / 180); ctx.scale(m[3], m[4]); } } ctx.globalAlpha = a * z.o; const line = () => { if (z.s){ ctx.strokeStyle = z.s; ctx.lineWidth = z.w; ctx.lineCap = z.c; ctx.lineJoin = z.j; ctx.stroke(z.p); } }; if (z.b) line(); if (z.f){ ctx.fillStyle = z.f; ctx.fill(z.p); } if (!z.b) line(); }
    if (m) ctx.restore(); ctx.restore();
  }
  const draw = (ctx, p, pose, o) => { o = o || {}; const own = pose && typeof pose === "object", P = own ? pose : POSES[pose || poseOf(p, o.lg || p.lg || "nfl")]; paint(ctx, list(p, !own && (KNOWN[p.id] || {}).l ? flip(P) : P, o), o); };

  /* ---------- pictures ---------- */
  const image = async (t, w) => { if (typeof t !== "string") t = new XMLSerializer().serializeToString(t); const v = t.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/), im = new Image(); w = w || 600; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(t.replace("<svg ", '<svg width="' + w + '" height="' + Math.round(w * v[2] / v[1]) + '" ')); await im.decode(); return im; };

  /* 88 is 7'4", in our own block letters the inches are two short strokes */
  const feet = h => Math.floor(h / 12) + "'" + h % 12 + '"', tall = h => feet(h).replace('"', "''");
  /* the wall: men next to each other on one floor, a line for every foot. list: [{p, lg, name}], w and h in units. Gives back an <svg> as text */
  function wall(list, o){
    o = o || {}; const w = o.w || 380, h = o.h || 340, floor = o.floor || 46, base = h - floor, n = list.length, out = [], y = u => base - u, wd = (t, x, yy, hh, max, col, more) => '<path d="' + window.ART.word(t, x, yy, hh, max, null, 12) + '" fill="' + col + '"' + (more || "") + "/>", rect = (x, yy, ww, hh, f, r, more) => '<rect x="' + x + '" y="' + yy + '" width="' + ww + '" height="' + hh + '" fill="' + f + '"' + (r ? ' rx="' + r + '"' : "") + (more || "") + "/>";
    out.push(rect(0, 0, w, h, "#2338C8")); for (let f = 0; f * 36 < base + 36; f += 2) out.push(rect(0, y((f + 1) * 36), w, 36, "#2C45DE"));
    for (let i = 1; i * 18 < base; i++) out.push(rect(0, y(i * 18) - (i % 2 ? .5 : 1.1), w, i % 2 ? 1 : 2.2, "#A9BAFF", 0, ' opacity="' + (i % 2 ? .28 : .7) + '"')); for (let f = 1; f * 36 + 14 < base; f++) if (f > 2) [18, w - 18].forEach(x => out.push(rect(x - 14, y(f * 36) - 9.5, 28, 19, "#EAF0FF", 6), wd(f + "'", x, y(f * 36) - 6, 12, 22, NAVY)));
    out.push(rect(0, base, w, floor, "#0B1450"), rect(0, base, w, 3, "#8EA4FF", 0, ' opacity=".8"'));
    const left = o.pad === undefined ? 44 : o.pad, room = (w - left * 2) / n;
    list.forEach((m, i) => { const S = size(m.p, m.lg), x = left + room * (i + .5), mean = (i ? size(list[0].p, list[0].lg).ht : n > 1 ? size(list[1].p, list[1].lg).ht : S.ht) - S.ht, t = html(m.p, {lg:m.lg, pose:m.pose || "stand", size:o.size, cut:o.cut, mirror:i > 0, eye:clamp(-mean / 6, -1, .8), key:"w" + i}), v = t.match(/viewBox="0 0 (\d+) (\d+)" data-u="(\d+) (\d+) (\d+)"/), top = S.ht * 3, W2 = v[1] / K4, H2 = v[2] / K4;
      out.push('<ellipse cx="' + x + '" cy="' + (base + 3) + '" rx="52" ry="8" fill="' + NAVY + '" opacity=".55"/>', t.replace("<svg ", '<svg x="' + (x - v[5]).toFixed(1) + '" y="' + (base + 10 - H2 + 1).toFixed(1) + '" width="' + W2 + '" height="' + H2 + '" '));
      const up = y(top) - 27, big = i === (o.hero || 0); out.push(rect(x - 29, up, 58, 20, big ? "#FFFFFF" : "#0B1450", 7, big ? "" : ' stroke="#A9BAFF" stroke-width="1.6"'), wd(tall(S.ht), x, up + 4, 12, 50, big ? NAVY : W), '<path d="M' + (x - 5) + " " + (up + 20) + "h10l-5 5.5Z" + '" fill="' + (big ? "#FFFFFF" : "#A9BAFF") + '"/>', wd(m.name || m.p.last || "", x, base + 14, 11.5, room - 8, W), wd(S.wt + " LB", x, base + 30, 9.4, room - 10, "#A9BAFF")); });
    return '<svg xmlns="http://www.w3.org/2000/svg" class="figw" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true" focusable="false">' + out.join("") + "</svg>";
  }
  /* a picture for the chat: 1080 square, up to five men true to scale on their stands, a title over them */
  async function lineup(men, o){
    o = o || {}; men = await learn(men.map(m => o.lg && !m.lg && !m.league ? Object.assign({lg:o.lg}, m) : m)); const Q = 1080, c = document.createElement("canvas"), x = c.getContext("2d"), n = men.length; c.width = c.height = Q; await Promise.all(["italic 900 100px Saira", "600 40px Sora"].map(f => document.fonts.load(f)));
    const g = x.createRadialGradient(Q / 2, 420, 40, Q / 2, 420, 900); g.addColorStop(0, "#5C78FF"); g.addColorStop(.45, "#2338D0"); g.addColorStop(1, "#080F3E"); x.fillStyle = g; x.fillRect(0, 0, Q, Q); x.save(); x.translate(Q / 2, 560); x.fillStyle = "rgba(255,255,255,.07)"; for (let i = 0; i < 20; i++){ x.rotate(PI / 10); x.beginPath(); x.moveTo(0, 0); x.lineTo(-90, -1300); x.lineTo(90, -1300); x.fill(); } x.restore();
    const L = men.map(m => { const t = html(m, {lg:m.lg || o.lg, pose:o.pose || m.pose, stand:1, name:m.last || m.name || ""}), v = t.match(/viewBox="0 0 (\d+) (\d+)" data-u="\d+ \d+ (\d+)"/); return {t, w:v[1] / 4, h:v[2] / 4, x:+v[3]}; }), near = .72, wide = L.reduce((a, b) => a + b.w * near, 0) + L[n - 1].w * (1 - near), high = Math.max(...L.map(l => l.h)), k = Math.min(1020 / wide, 720 / high), y = 930; let at = (Q - wide * k) / 2; L.forEach(l => { l.at = at; at += l.w * near * k; });      /* shoulder to shoulder: an arm may reach in front of the next one, the man in the middle stands in front */
    const floor = x.createLinearGradient(0, 800, 0, Q); floor.addColorStop(0, "rgba(6,11,46,0)"); floor.addColorStop(.35, "rgba(6,11,46,.82)"); x.fillStyle = floor; x.fillRect(0, 800, Q, 280);
    for (const l of L.map((l, i) => [Math.abs(i - (n - 1) / 2), l]).sort((a, b) => b[0] - a[0]).map(z => z[1])) x.drawImage(await image(l.t, Math.round(l.w * k)), l.at, y - l.h * k, l.w * k, l.h * k);
    x.textAlign = "center"; x.fillStyle = "#fff"; x.shadowColor = "rgba(3,6,34,.6)"; x.shadowBlur = 30; x.shadowOffsetY = 10; const T = String(o.title || "My " + (["", "one", "two", "three", "four", "five"][n] || n)).toUpperCase(); let s = 170; for (; s > 50; s -= 4){ x.font = "italic 900 " + s + "px Saira"; if (x.measureText(T).width < 980) break; } x.fillText(T, Q / 2, 60 + s * .74); x.shadowColor = "transparent"; if (o.sub){ x.font = "600 38px Sora"; x.fillStyle = "#DCE4FF"; x.fillText(o.sub, Q / 2, 60 + s * .74 + 58); }
    x.textAlign = "left"; x.fillStyle = "#C9D5FF"; x.font = "600 34px Sora"; x.fillText("joinexile.com", 60, Q - 52); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 58px Saira"; x.fillText("EXILE.", Q - 58, Q - 46); return c;
  }

  const node = t => { const d = document.createElement("div"); d.innerHTML = t; return d.firstChild; };

  /* An id and a league are enough. Shirt, number and position come from the list of players, height and weight from the pool of the best ones, and for the others from their own page */
  async function learn(list){
    const A = window.AR, cut = n => String(n || "").replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "").split(" ").slice(1).join(" ") || n || "", men = list.map(m => ({id:String(m.id), lg:m.lg || (m.league === "nba" ? "nba" : "nfl"), name:m.name || "", last:m.last || cut(m.name), t:m.t || "", num:m.num, pos:m.pos, ht:m.ht, wt:m.wt, pose:m.pose})); if (!A || !men.some(m => !m.ht || !m.t || !m.pos)) return men;
    await Promise.all(["nfl", "nba"].filter(g => men.some(m => m.lg === g)).map(async g => { const by = a => A.api(a, {league:g}, 36e5).then(d => new Map(d.rows.map(r => [String(Array.isArray(r) ? r[0] : r.id), r]))).catch(() => new Map()), [P, S] = await Promise.all([men.some(m => m.lg === g && (!m.t || !m.pos || m.num === undefined)) ? by("players") : new Map(), by("pool")]); men.forEach(m => { if (m.lg !== g) return; const r = P.get(m.id), s = S.get(m.id); if (r) m.t = r[2] || "", m.num = r[3], m.pos = r[4]; if (r && !m.name) m.name = r[1], m.last = cut(r[1]); if (s) m.ht = s.ht, m.wt = s.wt; }); }));
    await Promise.all(men.filter(m => !m.ht).map(m => A.api("player", {league:m.lg, id:m.id}, 36e5).then(d => { m.ht = d.p.ht; m.wt = d.p.wt; if (!m.pos) m.pos = d.p.pos; }).catch(() => {}))); return men;
  }

  /* ---------- the shelf: the men somebody follows, on a wooden board under little lamps, all in one scale. Four next to each other on a phone, eight on a laptop.
     Every place brings its own piece of the board, so the rows break by themselves. list: what the star button keeps, {id, league, name}. Gives back a promise of the finished block ---------- */
  const SHELF = `.shf{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));overflow:hidden;padding:0 14px 16px;border-radius:26px;background:radial-gradient(80% 60% at 50% 0,rgba(110,136,255,.5),transparent),linear-gradient(180deg,#2438C6,#111A70);box-shadow:var(--ring,none);color:#fff}
.shf__m{position:relative;display:block;min-width:0;color:#fff;text-decoration:none;container-type:inline-size;-webkit-tap-highlight-color:transparent} .shf__s{position:relative;display:block;height:196cqw;background:linear-gradient(#0A1040,#0A1040) 50% 0/2px 12cqw no-repeat}
.shf__s::before{content:"";position:absolute;left:50%;top:9cqw;width:34cqw;height:15cqw;margin-left:-17cqw;border-radius:17cqw 17cqw 3cqw 3cqw/14cqw 14cqw 3cqw 3cqw;background:linear-gradient(100deg,transparent 22%,rgba(255,255,255,.6) 30%,transparent 42%),linear-gradient(180deg,#F6C04A,#C07F1E 78%,#FFF8DC 79%);box-shadow:0 0 0 1.500px #0A1040} .shf__s::after{content:"";position:absolute;left:-14cqw;right:-14cqw;top:24cqw;bottom:0;background:linear-gradient(180deg,rgba(255,232,164,.5),rgba(255,226,150,.1) 78%,rgba(255,226,150,.2));clip-path:polygon(37% 0,63% 0,100% 100%,0 100%);pointer-events:none}
.shf__e .shf__s::after{opacity:.3} .shf__s>svg{position:absolute;z-index:3;bottom:-3cqw;max-width:none;overflow:visible;pointer-events:none;transform-origin:50% 100%;transition:.25s cubic-bezier(.3,1.5,.5,1);transition-property:scale,translate;filter:drop-shadow(0 2px 2px rgba(3,6,40,.45))} a.shf__m:active .shf__s>svg{scale:1.05 .94} @media (hover:hover) and (pointer:fine){a.shf__m:hover .shf__s>svg{translate:0 -8px}} .shf__m:focus-visible{outline:3px solid #fff;outline-offset:-3px;border-radius:14px}
.shf__b{position:relative;display:grid;place-items:center;min-height:2.500rem;margin:-6cqw 0 1.100rem;padding:.8rem 1px .3rem} .shf__b::before,.shf__b::after{content:"";position:absolute;inset:0 -1px} .shf__b::after{left:0;right:0} .shf__b::before{background:repeating-linear-gradient(180deg,transparent 0 6px,rgba(60,28,6,.24) 6px 7px),linear-gradient(180deg,#E3B074 0,#C98D4C .5rem,#F2C78E .5rem,#A9692F .62rem,#7E4A1E 88%,#53300F)} .shf__b::after{top:100%;bottom:-1rem;background:linear-gradient(180deg,rgba(3,6,40,.62),transparent)} .shf__m:nth-child(4n+1) .shf__b::before,.shf__m:nth-child(4n+1) .shf__b::after{left:-24px} .shf__m:nth-child(4n) .shf__b::before,.shf__m:nth-child(4n) .shf__b::after{right:-24px}
.shf__b b{position:relative;max-width:calc(99% / var(--k,1));padding:3px 4px 4px;transform:scaleX(var(--k,1));overflow:hidden;border-radius:5px;background:#FFF3DA;color:#2B1905;font:700 clamp(13px,.84rem,20cqw)/1.05 var(--num,sans-serif);text-overflow:ellipsis;white-space:nowrap} .shf__go{grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;margin-top:-6px;color:#fff;font-weight:600;font-size:.95rem;line-height:1.35;text-align:center;text-decoration:none} .shf__go .ico{flex:none} .shf__d{opacity:.34;filter:grayscale(1) contrast(.55) brightness(1.7)!important}
.shf__a::before{content:"";position:absolute;z-index:2;left:50%;bottom:-3cqw;width:4px;height:70cqw;margin-left:-2px;border-radius:3px;background:linear-gradient(90deg,rgba(214,226,255,.35),rgba(255,255,255,.85) 40%,rgba(170,190,255,.4))} .shf__a::after{content:"";position:absolute;z-index:1;left:50%;bottom:-7cqw;width:30cqw;height:8cqw;margin-left:-15cqw;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.7),rgba(190,206,255,.55) 80%,rgba(255,255,255,.85) 82%)} .shf__s>i{position:absolute;z-index:2;width:4px;height:4px;border-radius:50%;background:#FFF1C9;opacity:.7;animation:shfdust 7s linear infinite} @keyframes shfdust{0%{transform:translate(0,-30px);opacity:0}30%,70%{opacity:.75}100%{transform:translate(9px,54px);opacity:0}} .shf__s>svg{animation:shfbreath 3.6s ease-in-out infinite} .shf__m:nth-child(3n+2) .shf__s>svg{animation-delay:-1.3s} .shf__m:nth-child(3n) .shf__s>svg{animation-delay:-2.4s} @keyframes shfbreath{50%{transform:scale(1.005,1.013)}}
@media (max-width:699px){.shf.is-one>.shf__m:nth-child(n+5){display:none}} @media (min-width:700px){.shf{grid-template-columns:repeat(8,minmax(0,1fr));padding:0 22px 18px} .shf__m:nth-child(4) .shf__b::before,.shf__m:nth-child(4) .shf__b::after{right:-1px} .shf__m:nth-child(5) .shf__b::before,.shf__m:nth-child(5) .shf__b::after{left:-1px}} @media (prefers-reduced-motion:reduce){.shf__s>i,.shf__s>svg{animation:none;transition:none}}`;
  async function shelf(list, o){
    o = o || {}; const A = window.AR, h = A.h, el = window.EX.el, all = (list || []).filter(m => m && m.id);
    if (!document.getElementById("shf-css")){ const s = el("style"); s.id = "shf-css"; s.textContent = SHELF; document.head.append(s); }
    const men = await learn(all.slice(0, 8));
    const U = .5, place = (m, i) => { const s = h("span", "shf__s"), n = m && !m.dust ? el("a", "shf__m") : el("span", "shf__m shf__e"), b = h("span", "shf__b"); if (m){
        const f = window.FIG.svg(m, {lg:m.dust ? "man" : m.lg, size:120, pose:m.dust ? "stand" : 0, key:"sh" + i}), [u, v, mid] = f.dataset.u.split(" ").map(Number), x = 50 - mid * U, w = u * U; const air = !m.dust && POSES[poseOf(m, m.lg)].y > 4; f.style.cssText += ";width:" + w + "cqw;height:" + v * U + "cqw;left:" + Math.max(-24, Math.min(x, Math.max(124 - w, -24))).toFixed(1) + "cqw"; s.append(f); if (air){ const r = el("span", "shf__a"); r.style.left = (Math.max(-24, Math.min(x, Math.max(124 - w, -24))) + mid * U - 50).toFixed(1) + "cqw"; s.append(r); } m.go = () => play(f, m, {lg:m.lg, size:120, key:"sh" + i});
        if (m.dust){ f.setAttribute("class", "fig shf__d"); for (let k = 0; k < 7; k++){ const d = el("i"); d.style.cssText = "left:" + (12 + k * 12) + "%;top:" + (28 + k * 37 % 50) + "%;animation-delay:-" + k * 1.1 + "s"; s.append(d); } }
        else { const S = size(m, m.lg); const tag = el("b", null, m.last), n_ = m.last.length; if (n_ > 10) tag.style.setProperty("--k", Math.max(.72, 11 / (n_ + .8)).toFixed(2)); b.append(tag); n.href = "/player?id=" + encodeURIComponent(m.id) + "&league=" + m.lg; n.setAttribute("aria-label", m.name + (S.guess ? "" : ", " + Math.floor(S.ht / 12) + " foot " + S.ht % 12)); } }
      else { n.setAttribute("aria-hidden", "true"); } n.append(s, b); return n; };
    const seats = men.length ? men.slice() : [null, {id:"dust", dust:1, t:"", num:"", pos:"", ht:73, wt:190}]; while (seats.length < 8) seats.push(null);
    const go = (to, w) => { const a = el("a", "shf__go"); a.href = to; a.append(el("span", null, w), A.ico("next")); return a; }, n = h("div", "shf" + (men.length < 5 ? " is-one" : ""), ...seats.map(place), men.length ? all.length > 8 ? go("/players", "And " + (all.length - 8) + " more") : null : go("/players", "Follow a player. He moves in here."));
    /* now and then one of them does his move, as long as somebody can see it */
    if (men.length && window.IntersectionObserver){ let k = 0, due = 0; const next = ms => { clearTimeout(due); due = setTimeout(() => { if (!n.isConnected) return; if (!document.hidden) men[k++ % men.length].go(); next(5200); }, ms); }; new IntersectionObserver(x => { clearTimeout(due); if (x[x.length - 1].isIntersecting) next(1400); }, {threshold:.4}).observe(n); }
    return n;
  }
  const text = (p, o) => { const t = html(p, o); return o && o.size && o.size < 200 ? small(t) : t; };
  window.FIG = {html:text, svg:(p, o) => node(text(p, o)), frame, play, draw, list, paint, learn, image, wall, lineup, shelf, feet, long:last_, pose:(p, lg) => poseOf(p, lg), size, body, POSES, KNOWN, blend, flip, inches};
})();
