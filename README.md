# vor7ix.org

The VOR7IX site: home of **Gungnir Trade** (formerly JACK OF ALL TRADES). 
automatic trade platform for jupiter and kalshi

## Pages

| Path | Page |
| --- | --- |
| `/` | VOR7IX home |
| `/gungnir/` | Gungnir Trade: features, how it works, pricing, venues, FAQ |
| `/joat/` | Redirects to `/gungnir/` (also in `_redirects`) |
| `/mailing.html` | Opt-in mailing list (consent checkbox), posts to `/api/mailing`; see "Mailing list" below |
| `/waitlist.html` | Waitlist discontinued; points visitors to the demo and Gungnir Trade |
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
`_routes.json` and the `functions/` forwarder. $MISHKIT is discontinued for now: `/mishkit/`
links redirect to the home page, and its pages are kept in the
[MISHKIT](https://github.com/F33nxxx/MISHKIT) repo.

**The back end is not in this repo.** The waitlist (`/api/waitlist`), member login (`/api/app/...`),
member area (`/app/...`) and voucher pre-order (`/api/voucher`) are Pages Functions from the old
JACK OF ALL TRADES site; their source was never committed. They still run in deployment
`6d817d22` of vor7ix-site, which keeps the project's KV namespaces (USERS, VOUCHERS, WAITLIST)
and secrets. `functions/` forwards those paths to that deployment's permanent address
(see `functions/_lib/backend.js`). **Don't delete deployment 6d817d22** in the Cloudflare
dashboard until the back end is rewritten into `functions/`.

### Mailing list (lives in this repo)

`functions/api/mailing/[[action]].js` stores signups in the KV namespace **vor7ix-MAILING**
(id `ffd00fdd1f764d73b7cea29213aaed09`, bound as `MAILING` on the production project). Keys: `sub:<email>`
is the current record (status, unsubscribe token, consent wording, time, IP, country, browser) and
`ledger:<time>:<id>` is one immutable event per subscribe / resubscribe / unsubscribe.

- `POST /api/mailing` `{email, consent:true}` subscribes (consent is required; a hidden field catches bots).
- `GET /api/mailing/unsubscribe?e=<email>&t=<token>` one-click unsubscribe. Put each subscriber's `unsubscribeUrl` in every email.
- `GET /api/mailing/export` with `Authorization: Bearer <ADMIN_TOKEN>` returns the subscribed list for the emailing bot
  (`?status=all|unsubscribed`, or `?ledger=1` for the event ledger). `ADMIN_TOKEN` is the existing Pages secret.

#### Welcome-email engine

`workers/mailer/` is a separate Worker, **vor7ix-mailer** (`https://vor7ix-mailer.tobybranh.workers.dev`). Cron every
5 minutes: it scans `sub:` records, and for each `subscribed` one with no `welcomeSentAt` it sends the welcome letter
from `welcome@vor7ix.org` through Cloudflare Email Service (`send_email` binding), then stamps `welcomeSentAt`,
`welcomeMessageId` and adds a `welcome_sent` ledger event. Failures are recorded in `welcomeError`; real failures stop
after 5 attempts, while plan/setup errors (`E_RECIPIENT_PLAN_RESTRICTED`, `E_EMAIL_SENDING_NOT_READY`) keep retrying.
`POST /run` with `Authorization: Bearer <MAILER_KEY>` runs it now (key saved in `~/.vor7ix-mailer.key`, not in the repo).
Deploy it with `cd workers/mailer && npx wrangler@3 deploy` (not part of the Pages upload).
**Cloudflare's free Workers plan can only email verified destination addresses; Workers Paid is needed to email the public.**

Netlify (`vortixtechnology`) also builds a preview from this repo; it is not what serves vor7ix.org.

The pricing buttons still use **Stripe test-mode** checkout links (`buy.stripe.com/test_...`), as the
live site did. Swap in live links before taking real payments.

$MISHKIT has moved to its own project and is no longer part of this site.

The older Grok Bot template catalog is in `TEMPLATES.md`.
