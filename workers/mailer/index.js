// vor7ix-mailer: the mailing-list engine.
//
// Every 5 minutes (cron) it scans the MAILING KV namespace for subscribers who have opted in
// but have not been sent the welcome letter yet, emails them through Cloudflare Email Service,
// and records the result on the subscriber and in the ledger.
//
//   scheduled()                      cron: send welcome letters to new subscribers
//   POST /run  (Bearer MAILER_KEY)   same thing on demand; returns a JSON report
//
// A subscriber record (written by functions/api/mailing/[[action]].js) gets these fields here:
//   welcomeSentAt, welcomeMessageId   set once the letter is accepted for delivery
//   welcomeAttempts, welcomeError     retry bookkeeping (gives up after MAX_ATTEMPTS real failures)
const FROM = { email: "welcome@vor7ix.org", name: "VOR7IX" };
const REPLY_TO = "jackdonovan@vor7ix.org";
const ORIGIN = "https://vor7ix.org";
const MAX_ATTEMPTS = 5;
const SUBJECT = "Thank you for joining VOR7IX";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const unsubUrl = (rec) => `${ORIGIN}/api/mailing/unsubscribe?e=${encodeURIComponent(rec.email)}&t=${rec.token}`;

export function welcomeEmail(rec) {
  const unsub = unsubUrl(rec);
  const text = [
    "Thank you for joining the VOR7IX mailing list.",
    "",
    "We're grateful for your patronage. You're now on the list for Gungnir Trade news and new offers.",
    "",
    "What to expect: occasional emails about Gungnir Trade, the beta, and offers. No spam, and never a request for",
    "your keys, seed phrase, passwords or money. We will never DM or email you first asking for those.",
    "",
    "Start the free 30-day paper-trade demo any time: " + ORIGIN + "/demo.html",
    "",
    "Gungnir Trade is software, not a money printer. It has no proven edge, trading can lose money, and nothing",
    "here is financial advice.",
    "",
    "You received this because you opted in at vor7ix.org. Unsubscribe any time: " + unsub,
    "VOR7IX · vor7ix.org",
  ].join("\n");
  const html =
    `<!doctype html><html><body style="margin:0;background:#0b0d10;font-family:Arial,Helvetica,sans-serif;color:#e7e9ec">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">` +
    `<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#121519;border:1px solid #242a32;border-radius:10px">` +
    `<tr><td style="padding:28px 28px 8px;text-align:center"><div style="font:800 26px Georgia,serif;letter-spacing:.14em;color:#d6aa3e">VOR7IX</div>` +
    `<div style="font-size:11px;letter-spacing:.4em;color:#8b94a1;margin-top:4px">GUNGNIR TRADE</div></td></tr>` +
    `<tr><td style="padding:12px 28px 4px"><h1 style="margin:0 0 12px;font-size:20px;color:#fff">Thank you for joining us</h1>` +
    `<p style="margin:0 0 12px;line-height:1.55">We're grateful for your patronage. You're now on the VOR7IX mailing list for Gungnir Trade news and new offers.</p>` +
    `<p style="margin:0 0 12px;line-height:1.55"><strong>What to expect:</strong> occasional emails about Gungnir Trade, the beta and offers. No spam, and never a request for your keys, seed phrase, passwords or money. We will never DM or email you first asking for those.</p>` +
    `<p style="margin:18px 0;text-align:center"><a href="${ORIGIN}/demo.html" style="display:inline-block;background:#d6aa3e;color:#1a1204;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:6px">Start the free 30-day demo</a></p>` +
    `<p style="margin:0 0 14px;font-size:12px;line-height:1.5;color:#8b94a1">Gungnir Trade is software, not a money printer. It has no proven edge, trading can lose money, and nothing here is financial advice.</p></td></tr>` +
    `<tr><td style="padding:14px 28px 24px;border-top:1px solid #242a32;font-size:12px;color:#8b94a1;text-align:center">You received this because you opted in at vor7ix.org.<br>` +
    `<a href="${esc(unsub)}" style="color:#d6aa3e">Unsubscribe</a> &middot; VOR7IX &middot; vor7ix.org</td></tr>` +
    `</table></td></tr></table></body></html>`;
  return { text, html };
}

async function put(kv, rec) { await kv.put(`sub:${rec.email}`, JSON.stringify(rec)); }
async function ledger(kv, event, rec, extra = {}) {
  const at = new Date().toISOString();
  await kv.put(`ledger:${at}:${crypto.randomUUID().slice(0, 8)}`, JSON.stringify({ event, at, email: rec.email, source: "mailer", ...extra }));
}

export async function runOnce(env) {
  const report = { scanned: 0, sent: 0, skipped: 0, failed: 0, errors: [] };
  let cursor;
  do {
    const page = await env.MAILING.list({ prefix: "sub:", cursor, limit: 1000 });
    cursor = page.list_complete ? undefined : page.cursor;
    for (const k of page.keys) {
      const rec = await env.MAILING.get(k.name, "json");
      report.scanned++;
      if (!rec || rec.status !== "subscribed" || rec.welcomeSentAt || (rec.welcomeAttempts || 0) >= MAX_ATTEMPTS) { report.skipped++; continue; }
      const { text, html } = welcomeEmail(rec);
      try {
        const res = await env.EMAIL.send({
          to: rec.email, from: FROM, replyTo: REPLY_TO, subject: SUBJECT, text, html,
          headers: { "List-Unsubscribe": `<${unsubUrl(rec)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        });
        rec.welcomeSentAt = new Date().toISOString();
        rec.welcomeMessageId = res?.messageId || null;
        delete rec.welcomeError;
        await put(env.MAILING, rec);
        await ledger(env.MAILING, "welcome_sent", rec, { messageId: rec.welcomeMessageId });
        report.sent++;
      } catch (e) {
        const code = e?.code || "E_UNKNOWN";
        // Plan/setup problems are not the subscriber's fault: keep retrying on later runs without burning attempts.
        const transient = ["E_RECIPIENT_PLAN_RESTRICTED", "E_EMAIL_SENDING_NOT_READY"].includes(code);
        if (!transient) rec.welcomeAttempts = (rec.welcomeAttempts || 0) + 1;
        rec.welcomeError = `${code}: ${String(e?.message || e).slice(0, 200)}`;
        await put(env.MAILING, rec);
        report.failed++;
        report.errors.push({ email: rec.email, code });
        if (code === "E_EMAIL_SENDING_NOT_READY") break;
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
