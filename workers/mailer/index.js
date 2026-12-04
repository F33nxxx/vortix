// vor7ix-mailer: the mailing-list engine.
//
// Every 5 minutes (cron) it scans the MAILING KV namespace for subscribers who have opted in
// but have not been sent the welcome letter yet, emails them through Resend API,
// and records the result on the subscriber and in the ledger.
//
//   scheduled()                      cron: send welcome letters to new subscribers (requires WELCOME_ENABLED=true)
//   POST /run  (Bearer MAILER_KEY)   same thing on demand; returns a JSON report
//
// A subscriber record (written by functions/api/mailing/[[action]].js) gets these fields here:
//   welcome_sent, welcomeSentAt, welcomeMessageId   set once the letter is accepted for delivery
//   welcomeAttempts, welcomeError     retry bookkeeping (gives up after MAX_ATTEMPTS real failures)

import { buildWelcomeEmail, getFromAddress, getReplyTo } from "./welcome-email.js";

const ORIGIN = "https://vor7ix.org";
const MAX_ATTEMPTS = 5;

const unsubUrl = (rec) => `${ORIGIN}/api/mailing/unsubscribe?e=${encodeURIComponent(rec.email)}&t=${rec.token}`;

async function put(kv, rec) {
  await kv.put(`sub:${rec.email}`, JSON.stringify(rec));
}

async function ledger(kv, event, rec, extra = {}) {
  const at = new Date().toISOString();
  await kv.put(`ledger:${at}:${crypto.randomUUID().slice(0, 8)}`, JSON.stringify({ event, at, email: rec.email, source: "mailer", ...extra }));
}

async function sendWelcomeViaResend(env, rec) {
  if (!env.RESEND_API_KEY) {
    return { sent: false, reason: "api_key_not_set" };
  }

  const unsubscribeUrl = unsubUrl(rec);
  const { subject, text, html } = buildWelcomeEmail(rec, unsubscribeUrl);
  const fromAddress = getFromAddress(env);
  const replyTo = getReplyTo(env);
  
  const idempotencyKey = `sub:${rec.email}:welcome`;
  
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        from: fromAddress,
        to: rec.email,
        reply_to: replyTo,
        subject,
        text,
        html,
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      }),
    });
    
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      const error = data.message || response.statusText || `HTTP ${response.status}`;
      return { sent: false, reason: "api_error", error, status: response.status };
    }
    
    const data = await response.json();
    return { sent: true, messageId: data.id };
  } catch (err) {
    const error = err?.message || String(err);
    return { sent: false, reason: "fetch_error", error };
  }
}

export async function runOnce(env) {
  const report = { scanned: 0, sent: 0, skipped: 0, failed: 0, errors: [] };
  
  // Gate on WELCOME_ENABLED flag
  if (env.WELCOME_ENABLED !== "true") {
    report.skipped = 1;
    return report;
  }
  
  let cursor;
  do {
    const page = await env.MAILING.list({ prefix: "sub:", cursor, limit: 1000 });
    cursor = page.list_complete ? undefined : page.cursor;
    for (const k of page.keys) {
      const rec = await env.MAILING.get(k.name, "json");
      report.scanned++;
      
      // Skip if not subscribed, already sent, or hit max attempts
      if (!rec || rec.status !== "subscribed" || rec.welcome_sent || rec.welcomeSentAt || (rec.welcomeAttempts || 0) >= MAX_ATTEMPTS) {
        report.skipped++;
        continue;
      }
      
      try {
        const result = await sendWelcomeViaResend(env, rec);
        if (result.sent) {
          rec.welcome_sent = true;
          rec.welcomeSentAt = new Date().toISOString();
          rec.welcomeMessageId = result.messageId;
          delete rec.welcomeError;
          await put(env.MAILING, rec);
          await ledger(env.MAILING, "welcome_sent", rec, { messageId: rec.welcomeMessageId });
          report.sent++;
        } else {
          // Transient errors like quota don't burn attempts
          const transient = result.status === 429; // rate limited / quota
          if (!transient) {
            rec.welcomeAttempts = (rec.welcomeAttempts || 0) + 1;
          }
          rec.welcomeError = `${result.reason}: ${result.error || "unknown error"}`;
          await put(env.MAILING, rec);
          report.failed++;
          report.errors.push({ email: rec.email, reason: result.reason });
          
          // Stop if quota hit; retries will work on next cron
          if (transient) break;
        }
      } catch (e) {
        rec.welcomeAttempts = (rec.welcomeAttempts || 0) + 1;
        rec.welcomeError = `exception: ${String(e?.message || e).slice(0, 200)}`;
        await put(env.MAILING, rec);
        report.failed++;
        report.errors.push({ email: rec.email, reason: "exception" });
      }
    }
  } while (cursor);
  return report;
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(runOnce(env).then((r) => console.log("mailer", JSON.stringify(r))));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/run" && request.method === "POST") {
      const auth = request.headers.get("authorization") || "";
      if (!env.MAILER_KEY || auth !== `Bearer ${env.MAILER_KEY}`) return new Response("unauthorized", { status: 401 });
      return new Response(JSON.stringify(await runOnce(env)), { headers: { "content-type": "application/json" } });
    }
    return new Response("vor7ix-mailer", { status: 200 });
  },
};
