# Exile site

Static site for Exile. No build step. Vercel serves the files as they are.

## Pages
- `index.html` home page (`home.css`, `home.js`)
- `trader.html` a public profile and its record, served at `/t/<handle>`
- `dashboard.html` + `dashboard.js` the signed in trader's dashboard, at `/dashboard`
- `account.html` + `account.js` + `link.js` sign up, sign in, edit your profile, link accounts, at `/account`
- `play.html` + `play.css` + `play.js` your board: five slots a week, filled from screenshots of bets and trades, at `/play`. Not linked from the other pages yet
- `report.html` sample scouting report
- `rules.html`, `privacy.html`, `terms.html`

## Shared files
- `site.css` loaded by every page: colours, type, buttons, the labels that say where a number comes from, and the record kit
- `pages.css` layouts for the inside pages
- `site.js` keeps the top right buttons in step: "Log in" and "Sign up" when signed out, "Dashboard" when signed in
- `record.js` the record: box score, record chart with its time range buttons (1D, 1W, 1M, 3M, 1Y, All), source panels and trade ledger. Used by the profile, the dashboard and the sample on the home page
- `chart.js` the day by day chart used for sample months
- `data.js` all sample data. Nobody in it is a real person
- `config.js` contact email, LinkedIn, Supabase project
- `vendor/` the pinned Supabase browser library, used by the account page and the dashboard
- `vercel.json` clean URLs, the `/t/<handle>` rewrite, shortcuts, security headers

## The look
One family of colours on every page. The values live at the top of `site.css`.
- Public pages (home, profiles, report, rules, privacy, terms) are deep navy with light blue grey and white sections.
- Signed in pages (dashboard, account) are light: white surfaces on the same blue grey, navy text (`body.light`, `.tone-light`).
- One blue (`--stamp`) for the main button, the active tab, the chart line and "Verified". Green and red are only for gains and losses, at equal contrast.
- Headlines use the condensed display face. Numbers, labels and buttons use Barlow, in sentence case.
- Anything made up is dashed, hatched and says so.

Four labels, used the same way everywhere:
- **Verified** (solid blue, with a tick): read from a linked account
- **Sample** (dashed and hatched): made up numbers
- **Highlight** (outlined): a few rows picked out of a longer record
- **Written by the trader**: plain text, not checked

## Data
- Profiles live in the `profiles` table and photos in the `avatars` bucket. A profile shows in the home page Traders section only after `listed` is set to true in the Supabase table editor.
- Records live in `record_summary` and `record_trades`. Both are public and hold percents, prices and dates only. No dollar amount, no balance, no unit count.
- The functions that read linked accounts are Supabase Edge Functions. Their source is not in this repo.
- Plays on a board live in the `plays` table. The `receipts` Edge Function reads a screenshot, decides which week a play belongs to and when it locks, and is the only thing that writes. The screenshot is never stored. No dollar amount, no stake, no payout.
- No secret may ever be put in this repo. It is public.

To change the contact email, edit `contactEmail` in `config.js`.
Fonts are Big Shoulders Display and Barlow, both under the SIL Open Font License (see `fonts/`).
