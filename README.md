# vor7ix.org

The VOR7IX site: home of **Gungnir Trade** (formerly JACK OF ALL TRADES). Static HTML and CSS in a
Viking style that matches the Gungnir Trade app: dark iron, gold, Cinzel headings, knotwork and runes.

## Pages

| Path | Page |
| --- | --- |
| `/` | VOR7IX home |
| `/gungnir/` | Gungnir Trade: features, how it works, pricing, venues, FAQ |
| `/joat/` | Redirects to `/gungnir/` (also in `_redirects`) |
| `/waitlist.html` | Waitlist form, posts to `/api/waitlist` |
| `/app/login.html` | Member login, posts to `/api/app/login`, then goes to `/app/` |
| `/contact.html`, `/terms.html`, `/privacy.html` | Contact and draft legal pages |

## Editing

Each page's content lives in `site-src/` (first line: a small JSON header with the output path,
title and description). The shared nav, footer and fonts are in `tools/build.py`. After editing:

```
python3 tools/build.py    # rewrites the .html files at the repo root
```

Inside page content, `{{runes:SOME WORDS}}` draws those words in Elder Futhark runes and
`{{emblem}}` draws the Gungnir spear between the ravens.

## Deploying

The site is served by Cloudflare. The repo root is the site root: deploy it as-is. The back end
(`/api/waitlist`, `/api/app/login` and the `/app/` member area) is not in this repo; these pages call
the same endpoints as before, so keep that back end in place when deploying.

The pricing buttons still use **Stripe test-mode** checkout links (`buy.stripe.com/test_...`), as the
live site did. Swap in live links before taking real payments.

$MISHKIT has moved to its own project and is no longer part of this site.

The older Grok Bot template catalog is in `TEMPLATES.md`.
