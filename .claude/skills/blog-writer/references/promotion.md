# Promoting a Post: LinkedIn Teaser and Traffic

## The teaser

The author posts each long-form piece on LinkedIn as a short teaser with a link to the site. The
full post is not republished there: LinkedIn articles cannot run the interactive demos and charts,
and a copy on a high-authority domain can outrank the original in search.

Write the teaser as the author's stance, not as an abstract of the post:

- Open with the problem in the first person ("for almost two months I've been building…"). Never
  a backstory opener such as "In July I wrote…".
- Name what was already done right, so the claim cannot be dismissed as "you did it wrong".
- At most one number. One image instead of statistics ("the reefs of verbosity").
- A blunt conclusion, then one or two questions: the reader's experience, and the future.
- Plain spoken language, no aphorisms — polished lines read as machine-written.

The author's own teaser for 2026-12-04 is the model; Claude's draft was a numbers-heavy summary.

## Traffic: GoatCounter

The site counts visits with GoatCounter (no cookies, no consent banner).

- Dashboard: https://igorkonovalov.goatcounter.com — pages, referrers, countries, devices.
- Code: `GOATCOUNTER_CODE` in `src/lib/analytics.ts`; the script is added in
  `src/layouts/BaseLayout.astro`, production builds only. count.js skips localhost.
- Tag links shared outside the site with `?utm_source=<place>` (for example `linkedin`,
  `linkedin-comment`, `linkedin-carousel`) so the Referrers panel separates them. `lnkd.in`
  short links show up as LinkedIn anyway; the tag tells which post or slot they came from.
- To answer "did the teaser bring readers": open the post's page in the dashboard, set the date
  range to the days after publishing, and read its Referrers. The dashboard needs the author's
  login. For the API, a read-only token is in `~/.config/goatcounter/token` (mode 600, outside the
  repo). Read it inside the command so it never appears in the conversation:

  ```bash
  A="Authorization: Bearer $(cat ~/.config/goatcounter/token)"
  B=https://igorkonovalov.goatcounter.com/api/v0
  curl -s -H "$A" -H "Content-Type: application/json" "$B/stats/hits?limit=20"   # pages
  curl -s -H "$A" -H "Content-Type: application/json" "$B/stats/toprefs"         # referrers
  curl -s -H "$A" -H "Content-Type: application/json" "$B/stats/total"           # totals by day
  ```

  Never print, echo or commit the token.
