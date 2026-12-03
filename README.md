# Exile site

Static site for Exile. No build step. Vercel serves the files as they are.

Exile is a free game: friends fill a weekly board with plays they already made in any app (stocks, crypto, options, bets, parlays, prediction markets), each one read from a screenshot and scored on one scale.

## Pages
- `index.html` home page (`home.css`). One sample board, and popups for everything else
- `play.html` + `play.css` + `play.js` the board, at `/play`: five slots a week, filled from screenshots
- `account.html` + `account.js` sign up, log in and edit your profile, at `/account`
- `rules.html`, `privacy.html`, `terms.html` plain pages

## Shared files
- `site.css` the whole look: colour tokens, type, glass panels, buttons, chips, forms, popups, the plain page sheet
- `home.js` opens and closes popups. Any button with `data-pop="some-id"` opens the `<dialog class="pop" id="some-id">`. Loaded by the home page and the board
- `site.js` keeps the Log in and Your board buttons in step with who is signed in
- `config.js` contact addresses and the public Supabase settings
- `vendor/` the pinned Supabase browser library
- `vercel.json` clean URLs, redirects from old pages, security headers

## The look
- A light blue ground, frosted glass panels, deep navy text, one cobalt blue for actions. Green and red are only gains and losses.
- One typeface, Sora, under the SIL Open Font License (see `fonts/`).
- Every colour is a token at the top of `site.css`. `data-theme="night"` on `<html>` swaps in the dark set. Add `?theme=night` or `?theme=day` to any address to switch and remember it.
- Detail lives in popups, not on the page.

## Data
- Profiles live in the `profiles` table and photos in the `avatars` bucket.
- Plays live in the `plays` table. Odds, cents, percents and points only. No dollar amount, no stake, no balance, no unit count.
- Two Supabase Edge Functions do the work. Their source is not in this repo.
  - `receipts` reads a screenshot, decides which week a play belongs to and when it locks, and is the only thing that writes plays. The screenshot is read once and never stored.
  - `feed` matches each pick to a real game and prices it from a sports data feed. Only `receipts` may call it.
- No secret may ever be put in this repo. It is public.

To change the contact email, edit `contactEmail` in `config.js`.
