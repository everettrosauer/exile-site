/* Exile: the link that grows us, the one in a group chat. /in/CODE (an NBA night: /in/CODE?league=nba)

   People never see this. vercel.json sends them straight on to /knockout?code=CODE. Only the apps that draw a preview of a link (iMessage, WhatsApp, Discord, _in/apps.js knows them)
   come here, and get a small page that says the group's own name and who is in: "Sunday Crew: 4 are in. Are you?", with a picture of exactly them.

   /api/in?code=CODE&league=nba             the page (this is where /in/CODE leads)
   /api/in?pic=CODE-nba-123456.jpg          the picture, 1200 by 630, a JPEG, drawn by _in/draw.js. The number only makes the address new when the group has changed: chat apps keep a picture
                                            for weeks. All in one word, so there is no & in it that an old app could trip over

   Nobody can make us write something: an address holds a code and nothing else, the name comes from the group and goes through the word filter (_in/words.js).
   A bad code, a group that is gone, a server that is down: the preview of /knockout, never an error. Every question to the server counts as one invite opened,
   so Vercel keeps the page for a minute and the picture for ten. A person who ends up here anyway is sent on (three ways: the answer, a line of script, a plain link). There is no way back
   from /knockout to here, so nothing can go in circles, and an app is never sent anywhere. What stands behind a # (who the chat still waits for, three picks for a friend: chairs.js) never gets
   here, no server sees it: the browser carries it along, over the answer by itself, over the line of script because that one adds it. */
import {tidy, person, under} from "./_in/words.js";
import {isApp, SOURCE} from "./_in/apps.js";
import {draw} from "./_in/draw.js";
import {safe, THIN} from "./_in/safe.js";
const HOME = "https://vyjgpqpinjgxgyseasdq.supabase.co/functions/v1/knockout?forceFunctionRegion=us-east-1", SITE = "https://www.joinexile.com", LOOK = 4;      /* LOOK: one more when the drawing changes */
const GENERAL = {title:"Win it once and never shut up about it.", text:"Three free picks on real NFL and NBA lines. The worst scores in your group go home. One wins it all.", pic:SITE + "/og/knockout.jpg?v=3", alt:"Four jerseys stand on two cliffs, a man falls into the gap between them and his hat flies off, with the words Pick 3. Don't get exiled."};
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]), number = (...a) => { let h = 2166136261; for (const c of JSON.stringify(a)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h % 899999 + 100000; };

const nobody = {};      /* the picture without a group, one a sport, drawn once: three friends keep a place free */
/* the last pictures by what is on them: a made up number or something behind the address is a new address for Vercel, but nothing is drawn twice. No redirect here: each question to the server counts as one invite opened */
const drawn = new Map(), once = (o, k = JSON.stringify(o)) => { const v = drawn.get(k) || draw(o); drawn.delete(k); drawn.set(k, v); if (drawn.size > 24) drawn.delete(drawn.keys().next().value); return v; };

/* The group behind a code, or null */
async function group(code, nba, b){
  try {
    const r = await fetch(HOME, {method:"POST", signal:AbortSignal.timeout(5000), headers:{"Content-Type":"application/json"}, body:JSON.stringify(Object.assign({action:"load"}, nba ? {sport:"nba"} : {}, {code}, b ? {b} : {}))});
    const v = r.status === 200 ? (await r.json()).invite : null; if (!v || typeof v !== "object") return null; const n = tidy(v.name), count = Math.max(0, Math.min(999, Math.floor(Number(v.players)) || 0));
    return {title:n ? n.title : "", shown:n ? n.shown : "Your group chat", by:person(v.by), count, looks:(Array.isArray(v.looks) ? v.looks : []).slice(0, Math.min(6, count)).map(x => String(x).slice(0, 40)), late:!!v.late, full:!!v.full, nba};
  } catch (_) { return null; }
}
/* The words over and under the picture, the way a friend says it. A chat shows about 45 letters of a title: with a long name the question at its end would be cut off, so the name moves to the line under it (the picture has it, too) */
function words(g){
  const name = g.title || "Your group chat", many = g.count + " are in. " + (g.full ? "It's full." : g.late ? "You're late." : "Are you?"), long = name.length + 2 + many.length > 45, one = !g.full && g.count < 2;
  return {
    title:one ? (g.by || "A friend") + " wants you in" + (g.title ? " " + g.title : "") : (long ? "" : name + ": ") + many,
    text:(long && !one ? name + ". " : "") + under(g),
    alt:name + ". " + (g.count === 1 ? "1 is in" : g.count + " are in") + ", each in front of a round light" + (g.full ? "." : ", next to an empty place that says you.")};
}

export default { async fetch(request){ return safe(await answer(request), THIN); } };
async function answer(request){
    const url = new URL(request.url), q = url.searchParams, head = request.method === "HEAD", H = {"X-Robots-Tag":"noindex"};
    if (request.method !== "GET" && !head) return new Response("Use GET.", {status:405, headers:{"Cache-Control":"no-store"}});
    const pic = /^([a-z0-9]{1,12})(-nba|-nfl)?(-\d{1,6})?(\.jpg)?$/i.exec(q.get("pic") || ""), path = /^\/in\/([^/]+)$/.exec(url.pathname), code = String((q.has("pic") ? pic && pic[1] : path ? path[1] : q.get("code")) || "").toLowerCase(), good = /^[a-z0-9]{4,12}$/.test(code), nba = q.has("pic") ? !!pic && pic[2] === "-nba" : q.get("league") === "nba", b = (/^[a-z2-9]{5}$/.exec(String(q.get("b") || "").toLowerCase()) || [""])[0];      /* b: the sign of the friend who sent the link */

    if (q.has("pic")){
      const g = good ? await group(code, nba) : null, keep = g ? 600 : 30;
      const jpg = head ? null : g ? once({name:g.shown, count:g.count, looks:g.looks, nba, late:g.late, full:g.full}) : nobody[nba] || (nobody[nba] = draw({nba, looks:["exile-h", "exile-k", "exile-d"]}));
      return new Response(jpg, {headers:{...H, "Content-Type":"image/jpeg", "Cache-Control":"public, max-age=" + keep, "Vercel-CDN-Cache-Control":"max-age=" + keep}});
    }

    const on = [good && "code=" + code, nba && "league=nba", good && b && "b=" + b].filter(Boolean).join("&"), to = "/knockout" + (on ? "?" + on : "");
    if (!isApp(request.headers.get("user-agent"))) return new Response(null, {status:307, headers:{...H, Location:to, "Cache-Control":"no-store"}});
    const g = good ? await group(code, nba, b) : null, w = g ? {...words(g), pic:SITE + "/api/in?pic=" + code + (nba ? "-nba-" : "-nfl-") + number(LOOK, g.shown, g.count, g.looks, g.late, g.full) + ".jpg"} : GENERAL;
    const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(w.title)}</title>
<meta name="description" content="${esc(w.text)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#183A2C">
<meta property="og:site_name" content="Exile">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}${good ? "/in/" + code + (nba ? "?league=nba" : "") : "/knockout"}">
<meta property="og:title" content="${esc(w.title)}">
<meta property="og:description" content="${esc(w.text)}">
<meta property="og:image" content="${esc(w.pic)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(w.alt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/app/icon-180.png">
<script>if(!/${SOURCE}/i.test(navigator.userAgent))location.replace(${JSON.stringify(to)}+location.hash)</script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0E2119;font:600 1.1rem system-ui,sans-serif}a{padding:18px 28px;border-radius:16px;background:#FAF3E2;color:#0E2D20}</style>
</head>
<body><a href="${esc(to)}">${esc(g && g.title ? "Go to " + g.title : "Go to Exile")}</a></body>
</html>
`;
    const keep = g ? 60 : 15;
    return new Response(head ? null : page, {headers:{...H, "Content-Type":"text/html; charset=utf-8", "Cache-Control":"public, max-age=0, must-revalidate", "Vercel-CDN-Cache-Control":"max-age=" + keep}});
}
