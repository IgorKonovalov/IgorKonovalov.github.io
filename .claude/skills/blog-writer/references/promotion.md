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

### What the 2026-12-04 teaser did

It went viral. After about a day (2026-12-05): **17,045 impressions, 116 reactions, 123 comments,
2 reposts**. The post itself got 181 views in two days, about 150 of them from LinkedIn (web and the
Android app), so roughly 1% of impressions turned into a click. All earlier teasers drew a few readers.

Why it worked, as far as can be told:

- **More comments than reactions.** 123 comments against 116 reactions. LinkedIn ranks by discussion,
  and a comment shows the post to the commenter's network. The teaser was built to be argued with.
- **Against the current hype.** "Agent factories don't work" contradicts what most of the feed is
  selling, so both sides came to reply: people who agree and people who run such pipelines.
- **Credibility first.** Experience, the latest expensive models, a harness and his own supervision
  are listed before the conclusion. The reader cannot write it off as "you did it wrong", so the
  argument has to be about the claim.
- **A jab that names a shared enemy.** "Works only in presentations for managers" — engineers who are
  pushed toward agent factories recognise it at once. Still aimed at a role, never at a company or a
  person (see the reputation rule).
- **One image, no numbers.** "Steer the ship so it doesn't wreck on the reefs of verbosity",
  "entropy of code and docs grows". Easy to quote in a reply.
- **Two open questions about the reader.** Has it ever worked for you for months without supervision?
  Will it in the future? Anyone can answer from their own experience, no need to read the article.
- **Written in Russian, first person, plain speech.** Read as a person talking, not as content.

What to keep: a stance people can disagree with, earned credibility before it, one image, questions
anyone can answer. What not to read into it: one viral post is not a formula — the subject
(agents vs. humans) was hot. Impressions convert to readers at about 1%; the teaser's reach is
the discussion on LinkedIn, the site gets a small share of it.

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
