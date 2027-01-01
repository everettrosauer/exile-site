/* ------------------------------------------------------------------
   One place for the settings every page shares.

   contactEmail  The public contact address. If it is ever emptied, every
                 contact spot points to LinkedIn instead.
   founderEmail  Shown as a button in "Who is behind this". Empty hides it.
                 Both addresses forward to Everett's inbox through ImprovMX
                 (catch-all on joinexile.com). Receiving only, no sending.
   linkedin      The founder's public profile.
   phoneAuth     false: sign up and log in with an email and a password.
                 true: sign up and log in with a phone number and a text
                 code, no password. Turn it on only after the text provider
                 is connected in the database settings. Any build can be
                 previewed with /account?phone=1.
   arcade        true once the function "arcade" is up (coins, slips, ranks,
                 badges and the group chat kept on the server). While it is
                 false, coins, streaks and badges live on the player's own
                 device (pocket.js) and ranks and chat say they open soon.
   closet        The closet on the server, on since December 28, 2026 (the function "arcade", build 6qrbv5 or later): pennies and what
                 somebody wears are kept there and friends see it. Off switch: false. Then, and always without a login, /closet
                 works on the player's own device and nobody else sees it. The page looks the same.
   bye           "Delete my account" on the Me page deletes right away, on since
                 December 27, 2026 (the function "arcade", build 1hyyr5k or
                 later). false: the button opens a mail to contactEmail that
                 is written already, and a person does it.
   big           true once The Big One has its tables and its function "big"
                 in the database (one game for everybody on Exile, first board
                 January 13, 2027, 6 pm New York). While it is missing or
                 false, /big is a poster with a clock and asks no server.
   count         true once the counting tables are in the database (migration
                 numbers_v1) AND privacy.html says so. While it is missing or
                 false, nothing is counted.
   near          Where joinexile.com keeps the answers that are the same for
                 everybody (scores, players, lines, the open boards): the
                 small function api/sports.js, whose answers Vercel holds
                 close to the visitor. Empty: every page asks Supabase itself.
   rooms         Live links, on since December 27, 2026: one short link for a
                 whole chat, every phone in it shows the same game and updates
                 by itself (room.js, the migration "rooms" in exile-server).
                 Off switch: false. Then the friend games send the long link
                 that carries the whole game, and every friend sends it back.
   guest         A seat without a phone number (seat.js): a name is enough to
                 pick, to join and to start a group, the number comes later.
                 Nothing happens before "Anonymous sign-ins" is switched on in
                 the database settings (Authentication, Sign In / Providers):
                 the site asks for that by itself. The function "seat" has to
                 be up first, it moves a seat to an account. Off switch: false.
                 Then it is a number and a text code, as before.
   push          Pings on the phone, on since December 27, 2026: the public half
                 of the key the function "pings" signs with. The other half
                 never left the server. Off switch: "". Then the calendar
                 reminder takes the place of every ping button.
   herald        true once Exile may post in a group's own chat (GroupMe, Discord,
                 Slack): the function "herald" and its table are in the
                 database (migration herald_v1). Then /group has a card for it.
                 While it is missing or false nothing of it stands on a page,
                 no file of it is loaded and no server is asked.
   slip          true once Last Leg (/legs) may read the picture of a slip: the
                 function "slip" and its table are in the database (migration
                 slip_v1). Then the button there says "Upload a slip"
                 (legs-shot.js). While it is false people paste the words, no
                 file of it is loaded and no picture leaves the phone.
   supabase      Sign in and player profiles. The key is a publishable key:
                 on its own it can read public profiles and nothing else.
                 What a signed in person may change is enforced in the
                 database: only their own profile row and their own photo.
                 region is where the database lives. Every call to an Exile
                 function is sent to run there, beside the database. Without
                 it a function runs nearest the player, and each of its many
                 small database reads then crosses the country (measured
                 from California, the same call took 2.5 to 3 times as
                 long). Empty it and calls run nearest the player again.
------------------------------------------------------------------- */
window.EXILE = {
  contactEmail: "hello@joinexile.com",
  founderEmail: "everett@joinexile.com",
  linkedin: "https://www.linkedin.com/in/everett-rosauer-70479b1b5/",
  phoneAuth: true,
  arcade: true,
  closet: true,
  bye: true,
  near: "/api/sports",
  rooms: true,
  guest: true,
  push: "BOyKcOU5bUcRYII8gu_MKmncQAwxG_r9h3n1-U3kAIiYr6QzYXEjwluHungDspUT7xuN-k_9YUcfIimdEv0BkiQ",
  herald: false,
  slip: false,
  home: "/",            /* where the app's front door is. "/" once it takes over the front page */
  supabase: {
    url: "https://vyjgpqpinjgxgyseasdq.supabase.co",
    key: "sb_publishable_oVHFGG3GlPmlSsQB_kwXAw_SFSaccyR",
    region: "us-east-1"
  }
};

/* Fill every contact spot on the page. */
window.EXILE.contactHTML = function (subject) {
  var c = window.EXILE;
  if (c.contactEmail) {
    return '<a href="mailto:' + c.contactEmail + (subject ? "?subject=" + encodeURIComponent(subject) : "") + '">' + c.contactEmail + "</a>";
  }
  return '<a href="' + c.linkedin + '" rel="noopener">Everett Rosauer on LinkedIn</a>';
};
document.querySelectorAll("[data-contact]").forEach(function (el) {
  el.innerHTML = window.EXILE.contactHTML(el.getAttribute("data-contact") || "Exile");
});

/* A password reset link can land on any page. Remember that it was one, and carry it to the account page. */
try {
  if (/[#&]type=recovery/.test(location.hash)) {
    sessionStorage.setItem("exile_recovery", "1");
    if (!/^\/account/.test(location.pathname)) location.replace("/account" + location.hash);
  }
} catch (_) {}

/* A login can ride in the end of an address (#access_token=...): that is how the link in our own mails works, and all of those open /account.
   Anywhere else such an address is somebody's trick to swap the seat on this phone for their own, so it is not looked at. And on /account
   it never takes the place of another login without a question. Goes into createClient (app.js, account.js, arena.js). */
window.EXILE.auth = {auth: {detectSessionInUrl: function (url, params) {
  try {
    if (!params.access_token || !/^\/account(\.html)?\/?$/.test(url.pathname)) return false;
    var ref = new URL(window.EXILE.supabase.url).hostname.split(".")[0];
    var had = JSON.parse(localStorage.getItem("sb-" + ref + "-auth-token") || "null");
    var id = JSON.parse(atob(params.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub;
    return !had || !had.user || had.user.id === id || window.confirm("This link logs this phone in as somebody else. The seat you have here now is gone then. Go on?");
  } catch (_) { return false; }
}}};
