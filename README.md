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

Inside page content, `{{runes:SOME WORDS}}` draws those words in Elder Futhark runes,
`{{emblem}}` draws the Gungnir spear between the ravens, and `{{include:_name.html}}` pastes in
the file `site-src/_name.html`. Files whose names start with `_` are pieces for `include`, not pages.

### Home page intro

`site-src/_odin-intro.html` is the animated intro at the top of the home page: Odin flies around,
then dives and spears a rising green chart, which bursts. It loops every 10 seconds. Odin is two
cartoon cut-outs, `assets/odin-fly.webp` and `assets/odin-lunge.webp`, which the animation swaps.
The motion is CSS, in the "animated intro" section at the end of `assets/site.css`. Visitors who
ask for reduced motion see one still frame of the strike.

## Deploying

vor7ix.org and www.vor7ix.org are served by the Cloudflare Pages project **vor7ix-site**
(account "F33nxXx Account"). It is updated by direct upload, not from Git:

```
npx wrangler login         # once; wrangler 4 needs Node 22+
tools/deploy.sh            # preview: https://preview.vor7ix-site.pages.dev
tools/deploy.sh --live     # production: vor7ix.org
```

The script builds the pages and uploads them with `_headers` (security headers), `_redirects`,
`_routes.json`, the `functions/` forwarder, and the `/mishkit/` pages from the
[MISHKIT](https://github.com/F33nxxx/MISHKIT) repo, cloned next to this one. Those pages keep the
voucher terms online until $MISHKIT has its own site.

**The back end is not in this repo.** The waitlist (`/api/waitlist`), member login (`/api/app/...`),
member area (`/app/...`) and voucher pre-order (`/api/voucher`) are Pages Functions from the old
JACK OF ALL TRADES site; their source was never committed. They still run in deployment
`6d817d22` of vor7ix-site, which keeps the project's KV namespaces (USERS, VOUCHERS, WAITLIST)
and secrets. `functions/` forwards those paths to that deployment's permanent address
(see `functions/_lib/backend.js`). **Don't delete deployment 6d817d22** in the Cloudflare
dashboard until the back end is rewritten into `functions/`.

Netlify (`vortixtechnology`) also builds a preview from this repo; it is not what serves vor7ix.org.

The pricing buttons still use **Stripe test-mode** checkout links (`buy.stripe.com/test_...`), as the
live site did. Swap in live links before taking real payments.

$MISHKIT has moved to its own project and is no longer part of this site.

The older Grok Bot template catalog is in `TEMPLATES.md`.
