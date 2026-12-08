# Exile site

Static site for Exile. No build step. Vercel serves the files as they are.

Exile is a free fantasy league for friends. Each manager fills a weekly lineup with plays they already made in any app (bets, parlays, prediction markets, stocks, crypto, options). Every play is read from a screenshot, followed from public data and scored on one scale. Managers face off head to head each week.

## Pages
- `index.html` home page (`home.css`). One sample matchup, and popups for everything else. A signed in visitor is sent to `/matchup` (add `?site=1` to stay)
- `matchup.html` + `matchup.css` + `matchup.js` the matchup, at `/matchup`: one dark scoreboard (the score, the win chance, the live swing line), a thin ticker of the league's other matchups, both lineups as ticket stubs behind two tabs, each pick opened up as a ticket, and what changed. `/matchup?demo=1` shows made up data from `demo.js`, labeled as a demo
- `play.html` + `play.css` + `play.js` your lineup, at `/play`: five slots a week, filled from screenshots
- `league.html` + `league.js` (`league.css`) your leagues, starting one, standings, schedule, awards, the invite link and the commissioner's controls, at `/league`
- `join.html` + `join.js` an invite link, at `/join?code=...`. Shows the league before anyone signs in
- `manager.html` + `manager.js` a manager's page, at `/manager?user=...`. Only league mates can open it
- `account.html` + `account.js` sign up, log in and edit your profile, at `/account`
- `rules.html` + `rules.css` + `rules.js` How it works, at `/rules`: nine short screens with things to poke, then the full rules in a closed block. Every rule number lives in the `RULES` object at the top of `rules.js`; the same numbers sit in `rules.html` inside `data-n` marks so the page reads right with JavaScript off
- `privacy.html`, `terms.html` plain pages

## Shared files
- `site.css` the whole look: colour tokens, type, glass panels, buttons, chips, forms, popups, the phone tab bar, the live dot, the plain page sheet
- `app.js` shared by the app pages: calling the server, dates, points, avatars, toasts, sharing
- `home.js` opens and closes popups. Any button with `data-pop="some-id"` opens the `<dialog class="pop" id="some-id">`
- `site.js` keeps the nav in step with who is signed in
- `config.js` contact addresses and the public Supabase settings
- `vendor/` the pinned Supabase browser library
- `vercel.json` clean URLs, redirects from old pages, security headers

## The look
- A light blue ground, frosted glass panels, deep navy text, one cobalt blue for actions. Green and red are only gains and losses.
- Two typefaces, both self hosted under the SIL Open Font License (see `fonts/`): Sora for words, and Saira Condensed (`--num`, class `.d`) for big numbers only: scores, percents, points.
- Every colour is a token at the top of `site.css`. `data-theme="night"` on `<html>` swaps in the dark set. Add `?theme=night` or `?theme=day` to any address to switch and remember it.
- Detail lives in popups, not on the page.

## Data
- Nothing on a page decides a score. The server does, and the pages show what it sends.
- Every table is server only. Pages reach data through Supabase Edge Functions, whose source is kept in a private repository.
  - `receipts` reads a screenshot, works out which week a play belongs to and when it locks, and writes plays. The screenshot is read once and never stored.
  - `feed` matches each pick to a real game and prices it from a sports data feed.
  - `grade` runs on a timer. It follows every pick from public scores, box scores and prices, and settles it.
  - `league` leagues, invites, matchups, standings and profiles.
- Plays hold odds, cents, percents and points only. No dollar amount, no stake, no balance, no unit count.
- No secret may ever be put in this repo. It is public.

To change the contact email, edit `contactEmail` in `config.js`.
