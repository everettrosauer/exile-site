# Exile site

Static site for Exile. No build step. Vercel serves the files as they are.

## Pages
- `index.html` home page (`home.css`, `home.js`)
- `trader.html` a public profile and its record, served at `/t/<handle>`
- `dashboard.html` + `dashboard.js` the signed in trader's dashboard, at `/dashboard`
- `account.html` + `account.js` + `link.js` sign up, sign in, edit your profile, link accounts, at `/account`
- `report.html` sample scouting report
- `rules.html`, `privacy.html`, `terms.html`

## Shared files
- `site.css` loaded by every page: colours, type, buttons, the labels that say where a number comes from, and the record kit
- `pages.css` layouts for the inside pages
- `site.js` the account button ("Create your profile" for a new visitor, "Your account" for anyone who has one)
- `record.js` the record: box score, record chart, source panels and trade ledger. Used by the profile, the dashboard and the sample on the home page
- `chart.js` the day by day chart used for sample months
- `data.js` all sample data. Nobody in it is a real person
- `config.js` contact email, LinkedIn, Supabase project
- `vendor/` the pinned Supabase browser library, used by the account page and the dashboard
- `vercel.json` clean URLs, the `/t/<handle>` rewrite, shortcuts, security headers

## The one design rule
On public pages, numbers read from an account sit on a dark surface. Words written by people sit on paper. Anything made up is dashed, hatched and says so.

The dashboard is the exception: it is the owner's own workspace, so it is a light page (`body.light`, `.tone-light`). White surfaces on a blue grey ground, navy text, the cobalt for the main button, the active tab and the chart line. Green and red are kept for gains and losses there, with equal contrast.
Four labels, used the same way everywhere:
- **Verified** (solid blue, with a tick): read from a linked account
- **Sample** (dashed and hatched): made up numbers
- **Highlight** (outlined): a few rows picked out of a longer record
- **Written by the trader**: plain text, not checked

## Data
- Profiles live in the `profiles` table and photos in the `avatars` bucket. A profile shows in the home page Traders section only after `listed` is set to true in the Supabase table editor.
- Records live in `record_summary` and `record_trades`. Both are public and hold percents, prices and dates only. No dollar amount, no balance, no unit count.
- The functions that read linked accounts are Supabase Edge Functions. Their source is not in this repo.
- No secret may ever be put in this repo. It is public.

To change the contact email, edit `contactEmail` in `config.js`.
Fonts are Big Shoulders Display and Barlow, both under the SIL Open Font License (see `fonts/`).
