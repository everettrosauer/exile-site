/* Exile: one answer for everybody.

   Scores, players, teams, lines and the open boards are the same for every visitor. Two functions at Supabase know them. This one asks them
   once and lets Vercel keep the answer near the people for as long as it is good, so a thousand phones on a Sunday are one question
   every ten seconds. (A plain rewrite to Supabase was not enough: every answer from there brings a cookie, and Vercel never keeps those.)

   /api/sports?a=scores&league=nfl     the words of the function "sports", passed on as they are
   /api/sports?a=boards                the open boards ("lines" of the function "knockout")
   /api/sports?a=board&league=nba      the knockout page of somebody who is not logged in ("load" of the same)
   /api/sports?a=big&league=nfl        The Big One, what everybody sees (function "big"; not there: 404 comes through, the page is a poster then)

   Nothing personal goes through here. No login, no name, and only the words on the list below are passed on.
   Not there, or broken? arena.js asks Supabase itself, the way it always did. */
const HOME = "https://vyjgpqpinjgxgyseasdq.supabase.co/functions/v1/", NEXT_DOOR = "?forceFunctionRegion=us-east-1";
const WORDS = {
  a: /^(players|player|teams|team|scores|game|film|pool|lines|props|hot|leaders|rewind|boards|board|big)$/,
  league: /^(nfl|nba)$/, id: /^\d{1,12}$/, week: /^\d{1,2}$/, day: /^\d{4}-\d\d-\d\d$/, t: /^[A-Za-z]{2,5}$/
};
const SLOW = /^(players|teams|leaders|pool)$/;      /* good enough from this morning when the source is down. Scores are not */
const TYPE = "application/json; charset=utf-8";
const say = (status, error, more) => new Response(JSON.stringify({error}), {status, headers:{"Content-Type":TYPE, "Cache-Control":"no-store", ...more}});
/* X-Exile-Source: down says that this copy is fine and the source behind it is not (402: the plan of the month is used up, 429, 5xx, no answer). A page then waits longer and longer and does not run to the source itself (arena.js) */
const DOWN = {"X-Exile-Source":"down"}, full = status => status === 402 || status === 429 || status >= 500;
/* An open board on which no game has begun is the same all day. When the source is down the last one stays good until its first game starts, six hours at most. With a game on it does not: those numbers move. In seconds */
const still = (a, body) => {
  try {
    const d = JSON.parse(body), now = Date.parse(d.now), at = (a === "boards" ? d.boards : [d.board]).filter(b => b && b.status === "open").flatMap(b => [...(b.lines || []), ...(b.more || [])]).map(l => Date.parse(l.starts));
    return at.length ? Math.max(0, Math.min(21600, Math.floor((Math.min(...at) - now) / 1e3))) || 0 : 0;
  } catch (_) { return 0; }
};

export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") return say(405, "Use GET.");
    const ask = new URLSearchParams();
    for (const [k, v] of new URL(request.url).searchParams) {
      if (!Object.hasOwn(WORDS, k) || !WORDS[k].test(v) || ask.has(k)) return say(400, "That is not a question we know.");
      ask.set(k, v);
    }
    const a = ask.get("a"), board = a === "boards" || a === "board";
    if (!a) return say(400, "That is not a question we know.");
    try {
      const signal = AbortSignal.timeout(9000);
      const r = board
        ? await fetch(HOME + "knockout" + NEXT_DOOR, {method:"POST", signal, headers:{"Content-Type":"application/json"}, body:JSON.stringify(a === "boards" ? {action:"lines"} : ask.get("league") === "nba" ? {action:"load", sport:"nba"} : {action:"load"})})
        : await fetch(HOME + (a === "big" ? "big" : "sports") + NEXT_DOOR + "&" + ask, {signal});
      const body = await r.text();
      if (r.status !== 200) return new Response(body, {status:r.status === 402 || r.status === 429 ? 503 : r.status, headers:{"Content-Type":TYPE, "Cache-Control":"no-store", ...(full(r.status) ? DOWN : {})}});      /* Vercel hands out the last good copy after an error (stale-if-error). Its docs name 500s and a dead network, not 402: so a full house goes out as 503 */

      /* How long is it good? The function says so itself. While games run: ten seconds here, and never a second in the phone. */
      const says = r.headers.get("cache-control") || "", n = word => Number((new RegExp("(?:^|[ ,])" + word + "=(\\d+)").exec(says) || [])[1] || 0);
      const fresh = n("max-age"), more = n("stale-while-revalidate"), live = board || fresh <= 15, keep = board ? still(a, body) : 0;
      return new Response(body, {headers:{
        "Content-Type":TYPE,
        "Cache-Control":live ? "public, max-age=0, must-revalidate" : says,
        "Vercel-CDN-Cache-Control":live ? "max-age=10, stale-while-revalidate=10" + (keep ? ", stale-if-error=" + keep : "") : "max-age=" + fresh + ", stale-while-revalidate=" + more + (SLOW.test(a) ? ", stale-if-error=86400" : "")
      }});
    } catch (_) {
      return say(504, "That took too long. Try again.", DOWN);
    }
  }
};
