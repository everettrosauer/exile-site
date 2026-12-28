/* The word filter of the group chat, for the names that go on the invite picture. The lists and the check are those of exile-server/functions/arcade/words.ts, only the types are gone:
   change them there and carry them over (tests/invite/unit.mjs compares the two). The lists stay turned by 13 letters, nobody wants to read them by accident.
   What is added here: tidy() makes a name out of whatever a stranger typed, under() is the line under the picture. */
import ROAD from "../../road-brain.js";
const turn = s => s.replace(/[a-z]/gi, (c) => { const n = c.charCodeAt(0), b = n < 97 ? 65 : 97; return String.fromCharCode((n - b + 13) % 26 + b); });
const ANY = turn([
  "avttre avttn avttne avttbe avtth snttbg snttvg crqbcuvy cnrqbcuvy xvyylbhefrys xvyyhefrys xvyylnfrys xvyyhfrys xvyylbfrys unatlbhefrys fnaqavt"].join("")).split(" ");
const WORD = turn([
  "avt avtf avtt avttf avten avtyrg avtyrgf avoon avoonf avddn avddnf avppn arteb artebf artebrf artebvq pbba pbbaf wvtnobb wvtnobbf wvttnobb qnexvr ",
  "qnexvrf cvpxnavaal fcvp fcvpf fcvpx fcvpxf ornare ornaref jrgonpx jrgonpxf puvax puvaxf puvaxl tbbx tbbxf wnc wncf puvanzna puvanzra mvccreurnq ",
  "mvccreurnqf jbc jbcf qntb qntbf cbynpx cbynpxf cnxv cnxvf enturnq enturnqf gbjryurnq gbjryurnqf xvxr xvxrf urro urrof ulzvr lvq lvqf xnssve xnssvef ",
  "fdhnj fdhnjf vawha vawhaf tlccb pbbyvr pbbyvrf ubaxl ubaxvrf jbt jbtf zhmmvr zhmmvrf tbyyvjbt snt sntf snttl sntbg sntbgf sntt snttf qlxr qlxrf genaal ",
  "genaavrf genaalf furznyr furznyrf ynqlobl ynqloblf ubzb ubzbf yrfob yrfobf yrmmvr yrmob fyhg fyhgf fyhggl juber juberf phag phagf gjng gjngf fxnax ",
  "fxnaxf srzvanmv srzvanmvf ergneq ergneqf ergneqrq ergneqb ergnegrq shpxgneq shpxgneqf zbatbybvq zbatbybvqf fcnfgvp fcnfgvpf encr encrf encrq encvat ",
  "encvfg encvfgf encrl zbyrfg zbyrfgf zbyrfgrq zbyrfgre zbyrfgref zbyrfgvat crqb crqbf cnrqb cnrqbf crqborne vaprfg wnvyonvg ybyv ybyvf oybjwbo oybjwbof ",
  "unaqwbo unaqwbof evzwbo evzwbof tnatonat tnatonatf tnatonatrq phzfubg phzfubgf phzfyhg phzfyhgf phzqhzc phzqhzcfgre pernzcvr pernzcvrf ohxxnxr ",
  "qrrcguebng qrrcguebngf qrrcguebngrq znfgheongr znfgheongrf znfgheongrq znfgheongvat znfgheongvba ahqrf qvpxcvp qvpxcvpf zvys zvysf orfgvnyvgl xlf"].join("")).split(" ");
const LINE = turn([
  "(xvyy|xvy|xyy|xrry|unat|arpx|bss|fubbg|fgno|qebja|hanyvir|raq|ebcr|fgenatyr|tnf) (lbhe|he|lb|le|ln|l|h|gul|lbh|lbher) ?(frys|fryirf|frysf|fyrs|frsy) ; ",
  "(raq|gnxr) (lbhe|he|lb) bja (yvsr|yvirf) ; raq (lbhe|he|lb) yvsr ; (fyvg|phg|fynfu) (lbhe|he|lb) (bja )?(jevfgf?|guebng|irvaf) ; ",
  "(tb|fubhyq|cyrnfr|cyf|whfg|pna|naq|lbh|h) (naq )?(qevax (fbzr )?oyrnpu|whzc bss (n|gur|fbzr) (oevqtr|pyvss|ohvyqvat|ebbs|onypbal)|cynl va ",
  "genssvp|pbzzvg fhvpvqr|qebc qrnq) ; (tb|cyrnfr|cyf|cym) (naq )?(whfg )?qvr ; (lbh|h) (fubhyq|arrq gb|qrfreir gb|tbggn|bhtugn) (whfg |nyy |ernyyl )?qvr ",
  "; qvr va n (sver|ubyr|qvgpu|pne penfu) ; (ubcr|jvfu|cenl|cenlvat|ubcvat) (gung )?(lbh|h|ln|lnyy|ur|fur|gurl|(lbhe|he|uvf|ure) ",
  "(zbz|zbzf|zhz|zbgure|znzn|zbzzn|zbzzl|qnq|sngure|snzvyl|xvq|xvqf|jvsr|uhfonaq|fvfgre|fvf|oebgure|oeb|onol|fba|qnhtugre|ts|os|tveysevraq|oblsevraq|tvey|",
  "cneragf|tenaqzn|anan)) (nyy )?(shpxvat |whfg )?(qvr|qvrf|qvrq|ebg|ebgf|trg pnapre|trgf pnapre|trg nvqf|trgf nvqf|trg encrq|trgf encrq) ; chg ",
  "(n|gur|gung) (tha|ohyyrg) (gb|va|guebhtu) (lbhe|he|lb) (bja )?(urnq|zbhgu|fxhyy|oenva) ; oybj (lbhe|he|lb) (bja )?(oenvaf?|urnq) (bhg|bss) ; ",
  "(vyy|vzn|vzzn|v jvyy|jr jvyy|jryy|(vz|v nz|jr ner|jrer) ((whfg|fb|ernyyl|npghnyyl|yvgrenyyl|shpxvat) )?(tbaan|tbvat gb|thaan|tba|svaan|obhg gb|nobhg ",
  "gb)|v jnaan|v jnag gb|v jbhyq ybir gb|vq ybir gb|fbzrbar fubhyq|fbzrobql fubhyq) (whfg |shpxvat |ernyyl |yvgrenyyl |npghnyyl |crefbanyyl ",
  ")?(xvyy|zheqre|fubbg|fgno|fgenatyr|orurnq|ylapu|rkrphgr|pubxr|uheg|cbvfba|qebja|xvqanc) (lbh|h|ln|lnyy|(lbhe|he) ",
  "(zbz|zbzf|zhz|zbgure|znzn|zbzzn|zbzzl|qnq|sngure|snzvyl|xvq|xvqf|jvsr|uhfonaq|fvfgre|fvf|oebgure|oeb|onol|fba|qnhtugre|ts|os|tveysevraq|oblsevraq|tvey|",
  "cneragf|tenaqzn|anan)) (?!(n|na|gur|zl|fbzr|bire|guvf|arkg|va|ng|ba|jvgu|ntnva) ) ; xvyy (lbh|h|ln) (naq (lbhe|he) ",
  "(zbz|zbzf|zhz|zbgure|znzn|zbzzn|zbzzl|qnq|sngure|snzvyl|xvq|xvqf|jvsr|uhfonaq|fvfgre|fvf|oebgure|oeb|onol|fba|qnhtugre|ts|os|tveysevraq|oblsevraq|tvey|",
  "cneragf|tenaqzn|anan)|va (lbhe|he) fyrrc|jvgu zl oner) ; v xabj jurer (lbh|h|ln|lbhe ",
  "(zbz|zbzf|zhz|zbgure|znzn|zbzzn|zbzzl|qnq|sngure|snzvyl|xvq|xvqf|jvsr|uhfonaq|fvfgre|fvf|oebgure|oeb|onol|fba|qnhtugre|ts|os|tveysevraq|oblsevraq|tvey|",
  "cneragf|tenaqzn|anan)) (yvir|yvirf|fyrrc|fyrrcf|jbex|jbexf) ; (fubbg|oybj|obzo) hc (gur|lbhe|he|guvf|gung|uvf|ure|zl|n) ",
  "(fpubby|puhepu|zbfdhr|flantbthr|grzcyr|bssvpr|jbexcynpr|ubhfr|pevo|fgnqvhz|neran|znyy|nvecbeg) ; obzo (gur|lbhe|he|guvf|gung|uvf|ure|n) ",
  "(fpubby|puhepu|zbfdhr|flantbthr|grzcyr|bssvpr|ubhfr|fgnqvhz|neran|znyy|nvecbeg) ; ohea (qbja )?(lbhe|he|uvf|ure|gurve) (ubhfr|pevo|ubzr|cynpr) ; ",
  "(vyy|vzn|vzzn|v jvyy|jr jvyy|jryy|(vz|v nz|jr ner|jrer) ((whfg|fb|ernyyl|npghnyyl|yvgrenyyl|shpxvat) )?(tbaan|tbvat gb|thaan|tba|svaan|obhg gb|nobhg ",
  "gb)|v jnaan|v jnag gb|v jbhyq ybir gb|vq ybir gb|fbzrbar fubhyq|fbzrobql fubhyq) (shpxvat )?(oernx|fanc|fznfu|penpx|fyvg|phg|fubbg|pnir|onfu|evc|xvpx) ",
  "(lbhe|he|lb) (shpxvat |qnza |fghcvq )?(arpx|fxhyy|guebng|wnj|yrtf?|nezf?|xarrpncf?|xarrf|fcvar|grrgu|urnq|snpr|svatref) ; ",
  "(orng|fgbzc|xvpx|pubxr|fgno|fgenatyr) (lbh|h|ln) gb qrngu ; (lbh|h|ln) (qrfreir|qrfreirf) gb (or fubg|trg fubg|or xvyyrq|trg xvyyrq) ; ",
  "(shpx|shpxf|shpxrq|shpxvat|shpxva|shx) (lbhe|he|lb|ln|uvf|ure|gurve|zl|[n-m]+f) ([n-m]+ ",
  ")?(zbz|zbzf|zhz|zbgure|znzn|zbzzn|zbzzl|qnq|sngure|snzvyl|xvq|xvqf|jvsr|uhfonaq|fvfgre|fvf|oebgure|oeb|onol|fba|qnhtugre|ts|os|tveysevraq|oblsevraq|tve",
  "y|cneragf|tenaqzn|anan) ; ",
  "(onat|onatrq|onatvat|fznfu|fznfurq|fznfuvat|anvy|anvyrq|anvyvat|envy|envyrq|envyvat|fperj|fperjrq|fperjvat|cybj|cybjrq|uhzc|uhzcrq) ",
  "(lbhe|he|lb|ln|uvf|ure|gurve|[n-m]+f) (yvggyr |ubg |byq |sng ",
  ")?(zbz|zbzf|zhz|zhzf|zbgure|znzn|zbzzn|zbzzl|fvfgre|fvfgref|fvf|jvsr|ts|tveysevraq|qnhtugre|qnhtugref|tenaqzn|anan|tenaal|nhag|avrpr) ; ",
  "(fhpx|fhpxf|fhpxrq|fhpxvat|yvpx|yvpxf|yvpxvat|fjnyybj|tnt ba|pubxr ba) (ba )?(zl|uvf|ure|lbhe|he|gurve|n|fbzr|guvf) (ovt |sng |yvggyr |gval ",
  ")?(qvpxf?|pbpxf?|onyyf|onyyfnpx|ahgf|ahgfnpx|chffl|phz|pyvg|gvgf) ; (lbhe|he|lb|ure|(zbz|fvfgre|jvsr|tveysevraq|qnhtugre)f) ",
  "(gvgf|gvggvrf|obbof|chffl|intvan|avccyrf|pyvg|pbbpu|pbbpuvr) (?!nff ) ; (fraq|fraqvat|fubj|cbfg|yrnx|tbg|unf|frr|jnag) (zr |hf |uvz |gur |lbhe |he ",
  "|ure |uvf |fbzr )*(ahqr|anxrq (cvp|cvpf|cvpgher|cvpgherf|cubgb|cubgbf)|qvpx cvpf?|gvg cvpf?|gvggvrf|gvgf|obbof) ; qvpx cvpf? ; (oybj|unaq|evz) wbof? ; ",
  "phz (va|ba|vafvqr|nyy bire|sbe) (zr|lbh|h|ure|uvz|zl|lbhe|he|uvf) ; rng(vat)? ure (nff|chffl|bhg) ; ",
  "(puvyq|xvqf?|xvqqvr|xvqql|zvabef?|grra|haqrentr|cergrra|vasnag|onol|gbqqyre) (cbea|cbeab|frk|ahqrf) ; ",
  "(frk|frkg|frkgvat|fyrrc|fyrrcf|fyrrcvat|fyrcg|shpx|shpxf|shpxrq|shpxvat|onat|onatf|onatvat|onatrq|qngr|qngvat|gbhpu|gbhpuvat|gbhpurf|qvqqyr|qvqqyrf|qvq",
  "qyvat|ubbx hc|ubbxvat hc|ubbxrq hc) (jvgu )?((n|na|fbzr|yvggyr|lbhe|uvf|ure|gubfr|gurfr) )*(zvabef?|xvqf?|puvyq|puvyqera|yvggyr ",
  "(tveyf?|oblf?)|haqrentr( [n-m]+)?|gbqqyref?|cergrraf?|1[0-7] (lb|le|lef|lrne|lrnef)( byqf?)?) ; ",
  "(wrex|wrexf|wrexrq|wrexvat|wnpx|wnpxrq|wnpxvat|jnax|jnaxvat|snc|snccvat) (vg |bss )?(gb|ba) (lbhe|he|ure|uvf|[n-m]+f) ([n-m]+ ",
  ")?(zbz|zbzf|zhz|zhzf|zbgure|znzn|zbzzn|zbzzl|fvfgre|fvfgref|fvf|jvsr|ts|tveysevraq|qnhtugre|qnhtugref|tenaqzn|anan|tenaal|nhag|avrpr) ; v ",
  "(jnag|jnaan|jbhyq|arrq|tbggn) (gb )?(shpx|envy) (ure|uvz|lbh|h|he|lbhe [n-m]+) (?!hc ) ; (fynag|fynagrq|fyvg) ?rlr(f|q)? ; pnzry wbpxr[n-m]+ ; ",
  "(cbepu|fnaq|whatyr) (zbaxrl|zbaxrlf|ohaal|ohaavrf) ; puvat pubat ; pheel zhapuref? ; ",
  "(qvegl|shpxvat|shpxva|svygul|purnc|terrql|fghcvq|fzryyl|glcvpny|lbh) (wrj|wrjf|neno|nenof|zrkvpnaf?|zhfyvzf?|nfvnaf?|tlcfl|tlcfvrf|vzzvtenagf?|oynpx ",
  "crbcyr|oynpxf|tnlf|yrfovnaf?) ; wrj(rq)? (lbh|zr|uvz|ure|gurz|hf) (qbja|bhg) ; (lbh|h|fghcvq|yvggyr|shpxvat) dhrref? ; (gungf|gung vf|guvf ",
  "vf|he|lbher|lbh ner|h ner|h e|lbh|h|uryyn) (fb |shpxvat |fhpu |n |ernyyl |xvaqn )*tnl ; tnl nff ; (fb|gbb) tnl ; (urvy|unvy|fvrt) (uvgyre|urvy) ; ",
  "uvgyre jnf evtug ; tnf gur ; juvgr cbjre ; (unat|ylapu|xvyy|tnf|ohea|fubbg|rkgrezvangr) (nyy |gur |gurfr |gubfr |rirel )*(wrjf?|oynpxf|oynpx ",
  "crbcyr|tnlf|zhfyvzf?|zrkvpnaf?|nenof?|nfvnaf?|vzzvtenagf|jbzra|juvgr crbcyr) ; tb onpx gb (lbhe (bja )?pbhagel|nsevpn|gur whatyr|gur pbggba svryqf?) ; ",
  "cvpxvat pbggba ; (lbh|h|he|shpxvat|fghcvq|qhzo) pevccyrf?"].join("")).split(" ; ");
const FINE = turn([
  "puvaxf? va (gur|uvf|ure|gurve|lbhe|bhe|zl|vgf|gung|guvf) ([n-m]+ )?(nezbh?e|qrsra[pf]r|punva|jnyy) ; fcvp naq fcna ; xvxr ureanaqrm ; raevdhr xvxr ; ",
  "(ina|fbaal|wvzzl) qlxrf? ; arteb (angvbany |nzrevpna )?yrnthrf? ; evb arteb ; znvar pbbaf? ; pbba (encvqf|ubhaqf?|qbtf?) ; (pneevr|puevf) pbbaf? ; ",
  "ubzb fncvraf ; ubaxl gbaxf? ; xnssve yvzr ; favttref? ; favttrerq ; favttrevat ; ehql tnl ; (vz|v nz) (fb |irel |fhcre |ernyyl |uryyn )?tnl ; ",
  "(tnl|wrjvfu) (zneevntr|evtugf|cevqr|onef?|zra|zna|crbcyr|pbhcyr|sevraq|sevraqf|pbzzhavgl) ; fubbg (lbhe|he) ?frys va gur (sbbg|srrg) ; fubbg (lbh|h) ",
  "na? (grkg|zrffntr|yvax|qz) ; xvyy (lbh|h) jvgu xvaqarff"].join("")).split(" ; ");

// Letters of other alphabets (and small capitals) that look like ours, by their number. Accents, wide, round and fancy letters come apart by themselves (NFKD).
const LOOK = new Map("a:430,3b1,251,250,1d00 b:432,3b2,299,df,183 c:441,3f2,1d04,254 d:501,1d05,111,f0 e:435,3b5,1d07,25b,1dd,259,454 f:a730,192 g:261,262,581 h:43d,29c,4bb,127 i:456,3b9,131,26a,1d09,269,4cf j:458,1d0a k:43a,3ba,1d0b l:29f,142,4c0,1c0 m:43c,1d0d n:43f,3b7,274,578,146 o:43e,3bf,3c3,1d0f,f8,585,275 p:440,3c1,1d18 q:51b r:433,280,1d26 s:455,a731,3c2 t:442,3c4,1d1b,167 u:3c5,1d1c,57d,28a,3bc,b5 v:3bd,475,1d20 w:461,3c9,1d21,51d x:445,3c7 y:443,3b3,28f,4af z:1d22,290 N:39d H:397 Y:3a5 M:39c".split(" ").flatMap((x) => x.slice(2).split(",").map((n) => [String.fromCodePoint(parseInt(n, 16)), x[0].toLowerCase()])));
const LEET = new Map("0o 1i 3e 4a 5s 6g 7t 8b 9g @a $s !i |i +t".split(" ").map((x) => [x[0], x[1]]));
// Letters in black boxes and circles, and the flags' letters, stand in three rows of 26.
const boxed = c => { const n = c.codePointAt(0); for (const from of [0x1f130, 0x1f150, 0x1f170, 0x1f1e6]) if (n >= from && n < from + 26) return String.fromCharCode(97 + n - from); return c; };
const plain = s => [...s.normalize("NFKD")].map((c) => LOOK.get(c) || boxed(c)).join("").toLowerCase().replace(/[\p{M}\p{Cf}'\x60]/gu, "").replace(/./gu, (c) => { const n = c.codePointAt(0); return n === 0x2018 || n === 0x2019 || n === 0x2bc || n === 0x115f || n === 0x1160 || n === 0x3164 ? "" : LOOK.get(c) || c; });
// One piece between two spaces, as words. A number stays a number, a number inside a word is read as the letter it stands for ("one": what a 1 is, i or l).
const wordsOf = (chunk, one) => {
  const t = chunk.replace(/^[^a-z0-9@$]+|[^a-z0-9$]+$/g, "");
  return (!/[a-z]/.test(t) || /^\d+(st|nd|rd|th|s|k|x|m|yo|pts?|ers|am|pm|yds?)?$/.test(t) ? t.replace(/^(\d+)(yo)$/, "$1 $2") : t.replace(/[^a-z*#]/g, (c) => (c === "1" || c === "!" || c === "|" ? one : LEET.get(c) || " "))).split(/[^a-z0-9*#]+/).filter(Boolean);
};
const flat = (s, to) => s.replace(/([a-z])\1{2,}/g, to), once = s => s.replace(/([a-z])\1+/g, "$1"), pairs = s => (s.match(/([a-z])\1+/g) || []).length;
const words = new Set(WORD), slim = new Set([...WORD, ...ANY].map(once).filter((w) => w.length > 2)), fine = new RegExp(" (" + FINE.join("|") + ")(?= )", "g"), line = new RegExp(" (" + LINE.map((p) => (/ $|\)$/.test(p) && p.includes("(?!") ? p : p + " ")).join("|") + ")");
const self = new RegExp(" (" + LINE[0] + ") ");
const any = w => ANY.some((a) => w.includes(a)), hit = w => words.has(w) || any(w) || any(w.replace(/l/g, "i")) || any(w.replace(/^h/, "n"));
const STARS = [...ANY.slice(0, 7), ...WORD.filter((w) => w.length > 5)];
const starred = w => /[*#]/.test(w) && w.replace(/[*#]/g, "").length * 3 >= w.length * 2 && STARS.some((a) => a.length <= w.length && [...a].every((c, i) => w[i] === c || w[i] === "*" || w[i] === "#"));

/** Is there something in this that has no place in a group chat? */
export function rude(text) {
  const chunks = plain(text).split(/\s+/);
  return ["i", "l"].some((one) => ["$1$1", "$1"].some((to) => {
    const s = (" " + flat(chunks.flatMap((c) => wordsOf(c, one)).join(" "), to) + " ").replace(fine, " "), list = s.trim().split(" ");
    if (line.test(s) || self.test(once(s)) || list.some((w) => hit(w) || starred(w) || (pairs(w) > 1 && slim.has(once(w))))) return true;
    // Spelled out with spaces or dots between the letters, or cut into bits.
    for (const run of s.match(/(?<= )(?:[a-z] ){3,}/g) || []) { const j = run.replace(/ /g, ""); if (hit(j) || (/^[aiur]/.test(j) && hit(j.slice(1))) || (/^[aiur]?/.test(j) && slim.has(j))) return true; }
    return list.some((_, i) => [2, 3, 4].some((n) => { const bits = list.slice(i, i + n), j = bits.join(""); return bits.length === n && j.length > 5 && bits.every((b) => b.length < 5) && (ANY.includes(j) || ANY.includes(j.replace(/s$/, "")) || (words.has(j) && !j.startsWith("wet"))); }));
  }));
}

/* ---------- the name of a group, for a title and for the picture ---------- */
const PLAIN = {"ß":"ss", "æ":"ae", "Æ":"AE", "œ":"oe", "Œ":"OE", "ø":"o", "Ø":"O", "ł":"l", "Ł":"L", "đ":"d", "Đ":"D", "ð":"d", "Ð":"D", "þ":"th", "Þ":"TH", "ı":"i", "ħ":"h", "Ħ":"H", "’":"'", "‘":"'", "ʼ":"'", "`":"'", "´":"'", "“":'"', "”":'"', "–":"-", "—":"-", "•":" ", "·":" ", "|":" ", "~":" ", "…":"...", "€":"E", "£":"L"};
const LINK = /https?:|www\.|\/\/|[a-z0-9]\.(com|net|org|gg|io|co|me|ly|xyz|app|bet|tv|us|uk|ru|cn|info|link|site|shop|club|live|online|biz|top|vip)\b/i;      /* our picture is no place for somebody's address */
/** {title: the name as typed, for the words, shown: its plain capitals, for the picture} or null: nothing there we can or want to write on a picture. */
export function tidy(raw){
  const title = String(raw === null || raw === undefined ? "" : raw).normalize("NFC").replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}]+/gu, " ").replace(/\p{M}{3,}/gu, "").replace(/\s+/g, " ").trim(); if (!title) return null; const cut = [...title].slice(0, 30).join("").trim();
  const shown = [...cut].map(c => PLAIN[c] || c).join("").normalize("NFKD").replace(/\p{M}/gu, "").toUpperCase().replace(/[^A-Z0-9.,!?'"&+\-#@$%/():;*=_ ]/g, " ").replace(/\s+/g, " ").replace(/^[ ,.;:)\-/=_*]+|[ ,;:(\-/=_*]+$/g, "").slice(0, 34).trim(), n = s => (s.match(/[\p{L}\p{N}]/gu) || []).length;
  return n(shown) < 2 || n(shown) * 2 < n(cut) || rude(cut) || rude(shown) || LINK.test(cut) || LINK.test(shown) ? null : {title:cut, shown};
}
/** The first name of whoever sent it, or "" */
export function person(raw){ const n = String(raw || "").replace(/[^\p{L}\p{M}'\- ]/gu, "").trim().split(" ")[0]; return n.length < 2 || n.length > 16 || rude(n) ? "" : n; }
/** What the chat app says under the picture. g: {nba, late, full}. Before the playoffs a late friend reads that it is not for long, and in the days before the first Wild Card game it is about the real one.
    The dates are those of the site (road-brain.js), so it changes by itself. Never longer than 125 letters */
export function under(g, now = Date.now()){
  const big = g.nba ? null : ROAD.big(now), day = big && ROAD.long(big.first, "America/New_York");
  if (g.full) return "No seat left in this one. Start your own: pick 3 players, the worst score goes home. Free, no app.";
  if (g.late) return "They already started, so you start in exile. " + (day ? "On " + day + " everybody starts fresh. Pick 3 players. Free, no app." : "Pick 3 players, the best score there gets in. Free, no app.");
  return big && big.up ? "The playoffs run starts " + day + ". Four rounds, one of you wins on Super Bowl Sunday. Free, no app." : (g.nba ? "NBA night. " : "") + "Pick 3 players. The worst score goes home. Free, no app.";
}
