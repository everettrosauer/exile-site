# Exile site

Static site for Exile. The files in this folder are the site: open one, change it, look at it, nothing to install. When it goes live Vercel runs `node build/build.mjs` once and serves what that leaves in `out/`: the same files, with a print behind every script and style (`/table.js?v=4f3a9c21`) and the ones every page shares in one pack, so a second visit asks for the page and nothing else. How it works and how to switch it off stands on top of that file.

Exile is a free sports pick league for friends, built around the NFL playoffs. Football and basketball lead, and any sport works. Each manager brings three picks a week: screenshots of bets or parlays they already made in any sportsbook or pick app. All three count the same. Every pick is read from a screenshot, followed live from public data and scored 0 to 100, so a week is out of 300. Managers face off head to head each week, and last place gets exiled.

Money never matters here. Exile never reads or stores a stake, so a $1 slip and a $100 slip score the same. The site does not link to, promote or earn from any sportsbook.

## Pages
- `index.html` home page (`start.css`). One sample matchup on the 0 to 100 scale, the scoring in three small cards, the live tracker, the special event, and popups for everything else. A signed in visitor is sent to `/matchup` (add `?site=1` to stay)
- `matchup.html` + `matchup.css` + `matchup.js` the matchup, at `/matchup`: one dark scoreboard (the score, the win chance, the live swing line), a thin ticker of the league's other matchups, both lineups as ticket stubs behind two tabs, each pick opened up as a ticket with its legs, and what changed. `/matchup?demo=1` shows made up data from `demo.js`, labeled as a demo
- `play.html` + `play.css` + `play.js` your lineup, at `/play`: three picks a week, filled from screenshots
- `league.html` + `league.js` (`league.css`) your leagues, starting one, standings, schedule, awards, the invite link and the commissioner's controls, at `/league`
- `special.html` + `special.js` a league's special event: an extra slot for the league's own game. One player, the house, sets the lines and enters the result. No slip, no money
- `join.html` + `join.js` an invite link, at `/join?code=...`. Shows the league before anyone signs in
- `manager.html` + `manager.js` a manager's page, at `/manager?user=...`. Only league mates can open it
- `account.html` + `account.js` sign up, log in and edit your profile, at `/account`
- `rules.html` + `rules.css` + `rules.js` How it works, at `/rules`: short screens in seven steps (make a league, three picks a week, how points work, the live tracker, special events, fair play, money never matters), each with something to poke, then the full rules in a closed block. The scoring math on the page is a copy of the server's rule book, for the demos only. Every rule number lives in the `RULES` object at the top of `rules.js`; the same numbers sit in `rules.html` inside `data-n` marks so the page reads right with JavaScript off
- `privacy.html`, `terms.html` plain pages

## Shared files
- `site.css` the whole look: colour tokens, type, glass panels, buttons, chips, forms, popups, the phone tab bar, the live dot, the plain page sheet
- `app.js` shared by the app pages: calling the server, dates, points, avatars, toasts, sharing
- `home.js` opens and closes popups. Any button with `data-pop="some-id"` opens the `<dialog class="pop" id="some-id">`
- `site.js` keeps the nav in step with who is signed in
- `config.js` contact addresses and the public Supabase settings
- `vendor/` the pinned Supabase browser library
- `vercel.json` clean URLs, redirects from old pages, security headers
- `api/sports.js` the only code here that does not run in a browser: a small Vercel function that asks our Supabase functions once for everybody (scores, players, lines, the open boards) and lets Vercel keep the answer for a few seconds. No secrets, no logins. `near` in `config.js` turns it on, and a page that gets no good answer from it asks Supabase itself

## The look
- A light blue ground, frosted glass panels, deep navy text, one cobalt blue for actions. Green and red are only gains and losses.
- Two typefaces, both self hosted under the SIL Open Font License (see `fonts/`): Sora for words, and Saira Condensed (`--num`, class `.d`) for big numbers only: scores, percents, points.
- Every colour is a token at the top of `site.css`. `data-theme="night"` on `<html>` swaps in the dark set. Add `?theme=night` or `?theme=day` to any address to switch and remember it.
- Detail lives in popups, not on the page.

## Data
- Nothing on a page decides a score. The server does, and the pages show what it sends.
- Every table is server only. Pages reach data through Supabase Edge Functions, whose source is kept in a private repository.
  - `receipts` reads a screenshot, works out which week a pick belongs to and when it locks, and writes it. The screenshot is read once and never stored.
  - `feed` matches each pick to a real game and prices it from a sports data feed.
  - `grade` runs on a timer. It follows every pick from public scores and box scores, and settles it.
  - `league` leagues, invites, matchups, standings and profiles.
  - `special` a league's special event: the board, the picks on it and the result.
- Picks hold odds, percents and points only. No dollar amount, no stake, no balance, no unit count.
- No secret may ever be put in this repo. It is public.

To change the contact email, edit `contactEmail` in `config.js`.
