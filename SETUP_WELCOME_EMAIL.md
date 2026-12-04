# VOR7IX Welcome Email Setup (Resend)

## Overview

This document describes how to set up the welcome email feature for vor7ix.org subscribers. The welcome email is sent via **Resend**, a free transactional email service.

**Status:** OFF by default. The feature will not send until `WELCOME_ENABLED=true` is set in Cloudflare.

## Prerequisites

- Cloudflare account with access to vor7ix.org DNS and the Pages/Workers projects
- Resend account (free tier)

## Step 1: Create a Resend Account & Domain

1. Go to [Resend.com](https://resend.com)
2. Sign up for a free account (no credit card required)
3. In the Resend dashboard, navigate to **Domains**
4. Click **Add Domain** and enter `vor7ix.org`
5. Note the DNS records Resend shows (SPF, DKIM, DMARC)

## Step 2: Add DNS Records to Cloudflare

1. Log in to Cloudflare
2. Go to vor7ix.org → DNS
3. Add the three DNS records Resend provided:
   - **SPF record** (usually `v=spf1 include:...resend.com ~all`)
   - **DKIM record** (CNAME, supplied by Resend)
   - **DMARC record** (usually `v=DMARC1; p=none;`)
4. Wait for verification (typically a few minutes)
5. Return to Resend dashboard and verify the domain shows as **Verified**

## Step 3: Create a Resend API Key

1. In Resend dashboard, go to **API Keys**
2. Click **New API Key** (or use an existing key if already created)
3. Name it something like `vor7ix-prod` (optional)
4. Copy the API key

## Step 4: Store the API Key in Cloudflare

1. Go to Cloudflare → Pages → vor7ix-site → Settings → Environment Variables
2. Add a secret:
   - **Name:** `RESEND_API_KEY`
   - **Value:** Paste the API key from Resend
   - Scope: Production + Preview (or Production only)
3. Click **Save**
4. Repeat for the **vor7ix-mailer** Worker:
   - Settings → Environment Variables → Add Secret
   - **Name:** `RESEND_API_KEY`
   - **Value:** Same API key
   - Scope: Production + Preview

**Never commit the API key to Git or share it in chat. Keys go only in the Cloudflare vault.**

## Step 5: Set Environment Variables for Email Configuration (Optional)

If you want to customize the sender or reply-to address, add plaintext environment variables:

| Variable | Default | Purpose |
|----------|---------|---------|
| `WELCOME_FROM` | `VOR7IX <welcome@vor7ix.org>` | Sender address and name |
| `WELCOME_REPLY_TO` | `jackdonovan@vor7ix.org` | Reply-to address |

Add these in Cloudflare Pages **Environment Variables** (plaintext, not secret).

## Step 6: Enable Welcome Emails (After Testing)

1. Go to Cloudflare → Pages → vor7ix-site → Settings → Environment Variables
2. Add a plaintext variable:
   - **Name:** `WELCOME_ENABLED`
   - **Value:** `true`
   - Scope: Production only (leave Preview off for initial testing)
3. Click **Save**

## Step 7: Deploy

1. After merging this PR, run the Pages deploy:
   ```bash
   cd /path/to/vortix && tools/deploy.sh --live
   ```
2. Optionally, deploy the cron mailer (if not already deployed):
   ```bash
   cd workers/mailer && npx wrangler@3 deploy
   ```

## Testing

### Manual Test (via Pages Functions)

1. Set `WELCOME_ENABLED=true` in a **preview** environment (not production)
2. Go to https://preview.vor7ix-site.pages.dev/mailing.html (or test locally)
3. Submit your email address with consent checked
4. Check your email (including spam folder) within 10 seconds
5. Verify:
   - Subject: "You're in! Welcome to the Gungnir Trade crew"
   - Links work (Gungnir Trade, demo, pricing, etc.)
   - Unsubscribe link works (click it, verify "You're unsubscribed" page)
   - Phone: +1 645-999-1772 is visible
   - Footer shows postal address placeholder (marked as awaiting compliance info)
   - List-Unsubscribe headers are present

### Manual Test (via Cron Worker)

If you need to backfill welcome emails for existing subscribers:

1. Ensure `WELCOME_ENABLED=true` on the **vor7ix-mailer** Worker
2. Ensure `RESEND_API_KEY` is set
3. Run:
   ```bash
   curl -X POST https://vor7ix-mailer.tobybranh.workers.dev/run \
     -H "Authorization: Bearer <MAILER_KEY>" \
     -H "Content-Type: application/json"
   ```
   (Replace `<MAILER_KEY>` with the actual value from `~/.vor7ix-mailer.key`)
4. Check the JSON response for counts: `{scanned, sent, skipped, failed}`

## Resend Free Plan Limits

- **100 emails/day** (UTC calendar day, midnight UTC)
- **3,000 emails/month** (calendar month)
- **No overage billing** — sends past the cap fail with HTTP 429
- **3 verified domains** on the free plan

## Fallback: If Resend Quota is Hit

If the daily or monthly limit is reached:
1. The Pages Function and Worker will get HTTP 429
2. Failed sends are recorded in `welcomeError` but do not break the signup response
3. The cron Worker automatically retries on the next run (5 minutes)
4. Once the daily/monthly quota resets, retries resume automatically

## Disabling Welcome Emails

To stop sending welcome emails (e.g., for maintenance):

1. Go to Cloudflare → Pages/Workers → Environment Variables
2. Set `WELCOME_ENABLED` to any value other than `"true"` (e.g., `false`, or delete it)
3. Click **Save**

Existing signups remain in KV unchanged. When you re-enable, the cron Worker will only send to subscribers who haven't received a welcome yet (checked via `welcome_sent` flag).

## Troubleshooting

### No email arrives

- Check that `WELCOME_ENABLED=true` is set
- Check that `RESEND_API_KEY` is set and correct
- Check that `vor7ix.org` is verified in Resend dashboard
- Check spam folder
- Check Resend dashboard → Emails → Recent emails for delivery logs

### Email takes >10 seconds

- Pages Function has a 10-second timeout for the Resend API call
- If the API is slow, increase the timeout in `functions/api/mailing/[[action]].js` (search for `10000`)

### Cannot find subscriber record

- KV records are stored with key `sub:<email>` (lowercase)
- Use the export endpoint:
  ```bash
  curl "https://vor7ix.org/api/mailing/export" \
    -H "Authorization: Bearer <ADMIN_TOKEN>"
  ```

### Quota error (HTTP 429)

- Resend quota (100/day or 3,000/month) has been hit
- The Worker will retry after the quota resets (usually next UTC day or calendar month)
- For testing, consider using a low-volume test address first

## Postal Address Placeholder

The email footer includes a placeholder: `[POSTAL ADDRESS - awaiting compliance info]`

To fill this in with a real mailing address:
1. Get the address from Phoenix
2. Update `functions/_lib/welcome-email.js` and `workers/mailer/welcome-email.js`
3. Find the line in the HTML/text sections that says `[POSTAL ADDRESS - awaiting compliance info]`
4. Replace with the actual street address or PO box
5. Create a PR, merge, and redeploy

## Files Modified

- `functions/api/mailing/[[action]].js` — Pages Function signup endpoint (now sends via Resend)
- `workers/mailer/index.js` — Cron Worker (now sends via Resend, gated by WELCOME_ENABLED)
- `functions/_lib/welcome-email.js` — Shared email template builder
- `workers/mailer/welcome-email.js` — Shared email template builder (for Worker compatibility)

## References

- [Resend Documentation](https://resend.com/docs)
- [Resend Pricing](https://resend.com/pricing)
- [Resend + Cloudflare Workers](https://resend.com/docs/send-with-cloudflare-workers)
