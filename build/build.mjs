/* How Exile goes live. Vercel runs this once per deploy (vercel.json, "buildCommand") and serves what it leaves in out/.
     node build/build.mjs [out folder] [site folder]        nothing to install, about four seconds, the same folder always gives the same out/
   The files in the folder stay as they are: a page is still made and tried without any of this. What it does:

   1. PRINTS. Every script and style in the root gets a print behind its name, /table.js?v=4f3a9c21, wherever a page or a script names it ("/table.js" as a plain
      string). An answer to an address with a print may stay on a phone for a year (vercel.json), so a second visit asks for the page and nothing else.
      A print is made of the file AND of everything it can load later, so a change deep down reaches the page. Names without a print go on working: old tabs,
      the pages of api/page.js, a name somebody puts together at run time ("/" + k + ".js").
   2. PACKS. The scripts every page loads are one file (x-core.js), the ones of a page are another (x-group.js), the same with the styles. In a pack a file is
      not run, only put on the shelf: the page's own pack comes last and runs them all in the order of the page, each one for itself, so an error in one does
      not take the others down. A page with something in it this can not handle keeps its single files, that is all.
   3. NO MIX. Every script and pack knows its own print and looks at the address it was asked for. They differ when a deploy came in between, or when a browser kept
      the wrong answer. Then nothing is run: the files are asked for once more, past the browser's copy, and the page starts again (HEAD_ below, "heal"). Later on, in
      the middle of a visit, nobody is thrown out: the script runs like it always did and shell.js offers a reload.

   Turn it off: take "framework", "installCommand", "buildCommand" and "outputDirectory" out of vercel.json. Vercel then serves the folder as it is, like before.
   Something in the folder is broken (a script that does not parse, a style with an open bracket, a page that names a file that is not there): it stops with a
   sentence, and Vercel leaves the version that is live where it is. */
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import crypto from "node:crypto"; import {fileURLToPath} from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), SITE = path.resolve(process.argv[3] || path.join(HERE, "..")), OUT = path.resolve(process.argv[2] || path.join(SITE, "out"));
const stop = t => { console.error("\nThe build stopped, nothing goes live: " + t + "\n"); process.exit(1); }, note = t => console.log("  note: " + t), sha = t => crypto.createHash("sha256").update(t).digest("hex").slice(0, 8), rd = f => fs.readFileSync(path.join(SITE, f), "utf8");

/* the kit: every page has these. Stickers and pocket are files of their own: a stranger's front page does without them (the stickers come later, start.js), so the first screen does not wait for them */
const CORE = ["config.js", "site.js", "app.js", "art.js", "arena.js"], CORE_CSS = ["site.css", "arena.css"], ALONE = ["stickers.js", "pocket.js"];
/* what is not for visitors. api/ is built by Vercel itself, from the folder */
const NOT = new Set(["api", "build", "out", "node_modules", "vercel.json", "package.json", "package-lock.json"]), skip = f => f[0] === "." || NOT.has(f) || /\.md$/i.test(f) || path.join(SITE, f) === OUT;

/* ---------- read the folder ---------- */
if (!fs.existsSync(path.join(SITE, "index.html"))) stop("there is no index.html in " + SITE + ".");
if (OUT === SITE || SITE.startsWith(OUT + path.sep)) stop("the out folder can not be the site itself.");
if (fs.existsSync(OUT) && fs.readdirSync(OUT).length && !fs.existsSync(path.join(OUT, "prints.json"))) stop(OUT + " is there already and was not made by this script. Move it away first.");
const all = fs.readdirSync(SITE).filter(f => !skip(f)).sort(), root = all.filter(f => fs.statSync(path.join(SITE, f)).isFile()), pages = root.filter(f => f.endsWith(".html")), code = root.filter(f => /\.(js|css)$/.test(f) && f !== "sw.js");
if (root.some(f => /^x-/.test(f))) stop("a name with x- in front belongs to the packs: " + root.find(f => /^x-/.test(f)) + ".");
const T = new Map(code.map(f => [f, rd(f)])), H = new Map(pages.map(f => [f, rd(f)])), SW = root.includes("sw.js") ? rd("sw.js") : "";

/* ---------- is everything whole? ---------- */
const WORDS = new Set("break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static implements interface package private protected public await async eval arguments undefined NaN Infinity".split(" "));
const parse = (f, t) => { try { new vm.Script(t, {filename:f}); return ""; } catch (e) { const at = /:(\d+)\n/.exec(String(e.stack)); return e.message + (at ? " (line " + at[1] + ")" : ""); } };
/* Does a script leave a name of its own for the others (const, let, function on its top level)? Then it can not be put on a shelf. The engine itself says so: declare every word of the file first */
const open = (f, t) => { const ids = [...new Set(t.match(/[A-Za-z_$][\w$]*/g))].filter(x => !WORDS.has(x)); return /has already been declared/.test(parse(f, "let " + ids.join(",") + ";\n" + t)); };
const bare = t => t.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " ")).replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, "''"), whole = t => { let n = 0; const b = bare(t); if (/\/\*/.test(b)) return "a comment that never ends"; for (const c of b){ if (c === "{") n++; else if (c === "}" && --n < 0) return "a } too many"; } return n ? "a { without its }" : ""; };
for (const f of root.filter(f => f.endsWith(".js"))){ const e = parse(f, f === "sw.js" ? SW : T.get(f)); if (e) stop(f + " does not parse: " + e + "."); }
for (const [f, t] of T) if (f.endsWith(".css")){ const e = whole(t); if (e) stop(f + " has " + e + "."); }

/* ---------- prints ---------- */
/* art.js and rings.js look at their own address to find a neighbour. In a pack that is somebody else's address: they take the plain name instead, which gets its print like all others */
for (const [f, t] of T) if (f.endsWith(".js")) T.set(f, t.replaceAll("document.currentScript && document.currentScript.src", '""'));
const NAME = /(["'`])\/([\w-]+\.(?:js|css))\1/g, REG = /(\.register\(\s*")\/sw\.js"/g, wakes = f => /\.register\(\s*"\/sw\.js"/.test(T.get(f)), names = t => [...new Set([...t.matchAll(NAME)].map(m => m[2]))];
const self = sha(fs.readFileSync(fileURLToPath(import.meta.url))), own = new Map(code.map(f => [f, sha(f + "\0" + T.get(f))])), goes = new Map(code.map(f => [f, f.endsWith(".js") ? names(T.get(f)).filter(x => T.has(x)) : []]));
const swP = sha(self + SW), reach = f => { const got = new Set([f]), q = [f]; while (q.length) for (const n of goes.get(q.pop())) if (!got.has(n)){ got.add(n); q.push(n); } return [...got].sort(); };
const P = new Map(code.map(f => [f, sha([self, ...[...new Set([f, ...reach(f)])].map(x => x + own.get(x) + (wakes(x) ? swP : ""))].join("\n"))]));
const stamp = (t, f) => t.replace(NAME, (m, q, n) => P.has(n) ? q + "/" + n + "?v=" + P.get(n) + q : (n === "sw.js" || lost.add(f + " names /" + n), m)).replace(REG, (m, a) => a + "/sw.js?v=" + swP + '"'), lost = new Set();
const S = new Map(code.map(f => [f, stamp(T.get(f), f)]));
for (const m of lost) note(m + ", which is not there. The name stays as it is.");
for (const [f, t] of T) for (const m of t.matchAll(/"\/" \+ \w+ \+ "\.(?:js|css)"/g)) note(f + " puts a name together (" + m[0] + "). That file goes without a print, so it is asked for again every time.");
for (const [f, t] of T) if (/\.js$/.test(f)) for (const m of t.matchAll(/\/(?:\\\.)?(?:css|js)\$\/\.test\(|\.endsWith\("\.?(?:css|js)"\)/g)) note(f + " asks how a file's name ends (" + m[0] + "). Behind the name stands a print now (/x.css?v=1a2b3c4d), so this says no.");      /* race.js, December 28, 2026: its style sheet came as a script */

/* ---------- out ---------- */
fs.rmSync(OUT, {recursive:true, force:true}); fs.mkdirSync(OUT, {recursive:true});
const made = new Map(), put = (f, t) => { made.set(f, t); fs.writeFileSync(path.join(OUT, f), t); };
for (const f of all) if (!T.has(f) && !H.has(f)) fs.cpSync(path.join(SITE, f), path.join(OUT, f), {recursive:true, filter:x => { const n = path.basename(x); return n[0] !== "." && !/\.md$/i.test(n); }});
const IS = p => 'typeof XF!="undefined"&&XF.is("' + p + '");', shelf = f => 'XF.f["/' + f + '"]=(function(){\n' + S.get(f) + "\n});\n", mark = p => 'x-v{--v:"' + p + '"}\n';
for (const f of code) put(f, f.endsWith(".css") ? mark(P.get(f)) + S.get(f)
  : ALONE.includes(f) ? '(function(f){typeof XF!="undefined"&&XF.def("/' + f + '","' + P.get(f) + '",f)||f.call(globalThis)})(function(){\n' + S.get(f) + "\n});\n"      /* one address, two ways: a page's own tag (data-x) puts it on the shelf, a script that loads it later runs it */
  : IS(P.get(f)) + S.get(f));

/* ---------- packs ---------- */
const packs = {}, pack = (name, list, tail) => { const css = name.endsWith(".css"), body = list.map(f => css ? S.get(f).trimEnd() + "\n" : shelf(f)).join("") + (tail || ""), p = sha(self + name + body); if (!packs[name]){ packs[name] = {v:p, of:list}; put(name, css ? mark(p) + body : IS(p) + "\n" + body); } return "/" + name + "?v=" + p; };
const fine = new Map(code.filter(f => f.endsWith(".js")).map(f => [f, open(f, T.get(f)) ? "leaves a name for the others on its top level" : /\bcurrentScript\b/.test(bare(T.get(f))) ? "looks for its own tag" : ""]));
const plain = f => { const t = bare(T.get(f)); return !/@(?:import|charset|namespace)\b/.test(t); }, SCRIPTS = [...T].filter(([f]) => f.endsWith(".js")).map(x => x[1]).join("\n"), asked = f => new RegExp("(?:includes|indexOf|endsWith|querySelector|querySelectorAll|test|match)\\([^()]*/" + f.replace(".", "\\.")).test(SCRIPTS);      /* a style some script looks for by its name has to keep it (rings.css) */

/* What stands in front of the first script of every page. f: the shelf. is: am I the one this page asked for? no: a file that did not come. on: only for some (a page writes a script for people who were here before).
   run: all of them, in the order of the page. When something is wrong: heal. Never in a copy from sw.js (data-kept), and never twice in a minute */
const HEAD_ = `(function(w,d){var F={},O={},B=[],R=0,K="exile_fresh",kept=d.documentElement.hasAttribute("data-kept"),V=/[?&]v=(\\w+)/;
function get(u){return fetch(u,{cache:"reload"}).then(function(r){if(!r.ok)throw 0})}
function heal(go){var t,z=0,end=function(ok){if(z)return;z=1;ok?location.reload():go()};try{t=+sessionStorage.getItem(K)||0;if(Date.now()-t>6e4)sessionStorage.setItem(K,Date.now());else t=-1}catch(e){t=-1}if(kept||t<0||!w.fetch)return go();setTimeout(end,6e3);Promise.all(B.map(get)).then(function(){end(1)},function(){end()})}
function late(u){get(u).catch(Object);X.old=1;d.dispatchEvent(new Event("exile:old"))}
function css(f){d.querySelectorAll('link[rel=stylesheet][href*="?v="]').forEach(function(l){var t="";try{t=l.sheet.cssRules[0].style.getPropertyValue("--v")}catch(e){}if(t.replace(/\\W/g,"")!==V.exec(l.href)[1])f(l.href)})}
function one(n){if(F[n])try{F[n].call(w)}catch(e){setTimeout(function(){throw e})}}
function stuck(u,n){setTimeout(function(){get(u).then(function(){heal(function(){stuck(u,5)})},function(){stuck(u,n+1)})},[1500,4e3,1e4,3e4][n]||9e4)}
var X=w.XF={f:F,old:0,
is:function(p){var s=d.currentScript,m=s&&V.exec(s.src);if(!m||m[1]===p||kept)return;R?late(s.src):B.push(s.src)},
def:function(n,p,f){X.is(p);var s=d.currentScript;if(!s||!s.hasAttribute("data-x"))return 0;F[n]=f;return 1},
no:function(s){B.push(s.src);if(s.hasAttribute("data-run")&&!kept)stuck(s.src,0)},
on:function(){for(var i=0;i<arguments.length;i++)O[arguments[i]]=1},
run:function(l){if(!kept)css(function(u){B.push(u)});var go=function(){R=1;l.forEach(function(n){if(n[0]==="?"){n=n.slice(1);if(!O[n])return}one(n);if(n==="/arena.js")one("/app/kept.js")})};B.length?heal(go):go()}};
d.addEventListener("DOMContentLoaded",function(){if(R)return;R=1;if(!d.querySelector("[data-run]")){css(function(u){B.push(u)});if(B.length)heal(Object)}});
w.addEventListener("load",function(){if(!kept)setTimeout(function(){css(late)},9e3)})})(window,document)`.replace(/\n/g, "");
{ const e = parse("HEAD_", HEAD_); if (e) stop("the first script of the pages does not parse: " + e); }

/* The next page starts under the finger: on the tab bar and the menu on top the browser asks for the page when the finger comes down, and uses that answer when it goes up (one request, not two). Only there: a scroll
   often starts on a link in the page, and that would ask for a page nobody wanted. Browsers that do not know this do nothing */
const NEXT = '<script type="speculationrules">{"prefetch":[{"where":{"selector_matches":".tab a:not([aria-current]),.top nav a:not([aria-current])"},"eagerness":"conservative"}]}</script>\n';
const TAG = /<script defer src="\/([\w-]+\.js)"><\/script>/g, tag = (src, more) => '<script defer src="' + src + '"' + (more || "") + ' onerror="XF.no(this)"></script>', back = t => t.replaceAll("</script>", "<\\/script>");
const LINKS = /(?:<link rel="stylesheet" href="\/[\w-]+\.css">\n?)+/, note2 = new Set(), counts = [0, 0];
function page(f){
  let t = H.get(f); const k = f.replace(/\.html$/, ""), before = [...t.matchAll(/(?:src|href)="\/([\w-]+\.(?:js|css))"/g)].map(m => m[1]);
  for (const n of before) if (!P.has(n)) stop(f + " asks for /" + n + ", which is not there.");
  t = t.replace(/(<script>)([\s\S]*?)(<\/script>)/g, (m, a, b, c) => a + b.replace(/(?<!<script defer src=)(?<!<link rel="stylesheet" href=)(["'])\/([\w-]+\.(?:js|css))\1/g, (q, x, n) => P.has(n) ? x + "/" + n + "?v=" + P.get(n) + x : q) + c);      /* a small script in the page that asks for a file by itself (matchup.html, the demo) */
  /* the styles: they stand in one block on every page */
  const block = LINKS.exec(t); if (block){ const l = [...block[0].matchAll(/href="\/([^"]+)"/g)].map(m => m[1]), kit = CORE_CSS.every((x, i) => l[i] === x) && CORE_CSS.every(plain), rest = kit ? l.slice(CORE_CSS.length) : l, out = kit ? [pack("x-core.css", CORE_CSS)] : [];
    let run = [], n = 0; const flush = () => { if (run.length > 1 && kit) out.push(pack("x-" + k + (n++ ? "-" + n : "") + ".css", run)); else out.push(...run.map(x => "/" + x + "?v=" + P.get(x))); run = []; };
    for (const x of rest) if (plain(x) && !asked(x)) run.push(x); else { flush(); run = [x]; flush(); } flush(); t = t.replace(block[0], () => out.map(x => '<link rel="stylesheet" href="' + x + '">').join("\n") + "\n"); }
  /* the scripts. A page's own tags, and the ones an inline script writes for some people: if(...)document.write('<script defer ...>') */
  if (/<nav class="tab"/.test(t)) t = t.replace("</head>", () => NEXT + "</head>");
  const first = t.search(/<script defer src="/); if (first < 0) return put(f, t); let head = t.slice(0, first), tail = t.slice(first); const order = [], WRITE = /document\.write\('((?:<script defer src="\/[\w-]+\.js"><\\\/script>)+)'\)/g;
  const some = [...tail.matchAll(WRITE)].flatMap(m => [...m[1].matchAll(/src="\/([^"]+)"/g)].map(x => x[1])), list = [...tail.matchAll(/<script defer src="\/([\w-]+\.js)">/g)].map(m => m[1]), bad = list.find(x => fine.get(x)), kit = CORE.every(x => list.includes(x)) && !/<script defer src="\/[\w-]+\.js"[^>]/.test(tail.replace(WRITE, "").replace(TAG, ""));
  if (bad && kit) note2.add(bad + " " + fine.get(bad) + ", so the pages with it keep their single files");
  if (!kit || bad){ counts[1]++; t = head + "<script>" + HEAD_ + "</script>\n" + tail.replace(WRITE, m => stamp(m, f)).replace(TAG, (m, n) => '<script defer src="/' + n + "?v=" + P.get(n) + '"></script>').replace(/<script defer src="\/([\w-]+\.js)" /g, (m, n) => '<script defer src="/' + n + "?v=" + P.get(n) + '" '); return put(f, t); }
  for (const x of list) order.push((some.includes(x) ? "?/" : "/") + x);
  const only = l => l.filter(x => !CORE.includes(x) && !ALONE.includes(x)), solo = x => tag("/" + x + "?v=" + P.get(x), " data-x"), statics = [...tail.replace(WRITE, m => " ".repeat(m.length)).matchAll(TAG)], last = statics[statics.length - 1].index; let n = 1;
  const src = tail; tail = src.replace(new RegExp(WRITE.source + "|" + TAG.source + "\\n?", "g"), (m, tags, x, at) => {
    if (tags){ const l = [...tags.matchAll(/src="\/([^"]+)"/g)].map(q => q[1]), w = l.filter(q => ALONE.includes(q)).map(solo); if (only(l).length) w.push(tag(pack("x-" + k + "-" + ++n + ".js", only(l))));
      return "{XF.on(" + l.map(q => '"/' + q + '"').join() + ")" + (w.length ? ";document.write('" + back(w.join("")).replaceAll("'", "\\'") + "')" : "") + "}"; }
    return (at === statics[0].index ? tag(pack("x-core.js", CORE)) + "\n" : "") + (ALONE.includes(x) ? solo(x) + "\n" : "") + (at === last ? tag(pack("x-" + k + ".js", only(list.filter(q => !some.includes(q))), "XF.run(" + JSON.stringify(order) + ");\n"), " data-run") + "\n" : ""); });
  counts[0]++; put(f, head + "<script>" + HEAD_ + "</script>\n" + tail);
}
for (const f of pages) page(f);
for (const m of note2) note(m + ".");

/* ---------- a last look: every address leads to a file with that print ---------- */
for (const [f, t] of made) for (const m of t.matchAll(/["'`]\/([\w-]+\.(?:js|css))\?v=(\w+)["'`\\]/g)){ if (m[1] === "sw.js" ? m[2] !== swP : !made.has(m[1]) || m[2] !== (packs[m[1]] ? packs[m[1]].v : P.get(m[1]))) stop(f + " asks for /" + m[1] + "?v=" + m[2] + ", and there is no such file."); }
for (const [f, t] of made) if (f.endsWith(".js")){ const e = parse(f, t); if (e) stop("what was made for " + f + " does not parse: " + e + "."); }
put("prints.json", JSON.stringify({files:Object.fromEntries([...P].sort()), packs:Object.fromEntries(Object.entries(packs).sort().map(([k, x]) => [k, [x.v, ...x.of]])), worker:swP}, null, 1) + "\n");
console.log("Exile is built: " + pages.length + " pages (" + counts[0] + " with packs, " + counts[1] + " with single files), " + code.length + " scripts and styles, " + Object.keys(packs).length + " packs.");
