# BrunchLore

One small, curious question a day, served with history and a side of wit.

This is the source for the BrunchLore blog, a static site built with Jekyll and hosted on Cloudflare. It does not use analytics or cookies, and the fonts are hosted locally.

- New card: add a Markdown file to `_posts/` named `YYYY-MM-DD-short-title.md` with `title`, `number`, `lane`, `dek`, `starter` and `sources` in the front matter.
- Optional front matter: `topic` (History, Food, DIY, Science, Words, Parents' Corner or After Hours; defaults to `lane`) and `after_hours: true` for cheeky cards.
- `feed.json` feeds the iPhone app, so new posts reach the app without an app update. `_data/favorites.yml` sets "Reader favorites this week".
- Colors follow the reader's clock ("Brunch o'clock"), set in `assets/theme.js`.

Fonts: Inter, Space Grotesk and Playfair Display (Lore Concierge only), SIL Open Font License 1.1.
