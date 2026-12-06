// VOR7IX mailing list: opt-in signups kept in the MAILING KV namespace, with an append-only ledger
// of consent events. Written for a bot that emails offers and news.
//
//   POST /api/mailing                 {email, consent: true, source?, website?}  subscribe (needs consent)
//   GET  /api/mailing/unsubscribe     ?e=<email>&t=<token>   one-click unsubscribe (put this link in every email)
//   GET  /api/mailing/export          Authorization: Bearer <ADMIN_TOKEN>   the list for the bot
//                                     ?status=all|subscribed|unsubscribed  (default subscribed)
//                                     ?ledger=1 returns the event ledger instead
//
// KV layout:  sub:<email>            current record {email,status,token,consentText,consentAt,ip,country,ua,source,...}
//             ledger:<iso>:<rand>    one immutable event per subscribe / unsubscribe
//
// Welcome email via Resend (if WELCOME_ENABLED === "true" and RESEND_API_KEY is set):
// After a successful new subscribe or resubscribe, sends one welcome email through Resend.
// Records welcome_sent: true, welcomeSentAt, welcomeMessageId on success.
// On failure, records welcomeError but still returns {ok: true} so the form doesn't break.

import { buildWelcomeEmail, getFromAddress, getReplyTo } from "../../_lib/welcome-email.js";

export const CONSENT_TEXT =
  "I agree to receive emails from VOR7IX about Gungnir Trade, new offers and product news. I can unsubscribe at any time.";

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const html = (title, msg, status = 200) =>
  new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>` +
      `<body style="font:16px/1.5 system-ui,sans-serif;background:#0b0d10;color:#e7e9ec;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px;text-align:center">` +
      `<main><h1 style="color:#d6aa3e">${title}</h1><p>${msg}</p><p><a style="color:#d6aa3e" href="/">Back to vor7ix.org</a></p></main>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } }
  );

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;
const rand = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");

async function ledger(kv, event, rec, extra = {}) {
  const at = new Date().toISOString();
  const entry = { event, at, email: rec.email, source: rec.source, ip: rec.ip, country: rec.country, ua: rec.ua, ...extra };
  await kv.put(`ledger:${at}:${rand(4)}`, JSON.stringify(entry));
}

async function sendWelcomeEmail(env, rec) {
  if (env.WELCOME_ENABLED !== "true") {
    return { sent: false, reason: "welcome_disabled" };
  }
  
  if (!env.RESEND_API_KEY) {
    return { sent: false, reason: "api_key_not_set", error: "RESEND_API_KEY not configured" };
  }
  
  if (rec.welcome_sent || rec.welcomeSentAt) {
    return { sent: false, reason: "already_sent" };
  }
  
  if (rec.status !== "subscribed") {
    return { sent: false, reason: "not_subscribed" };
  }
  
  const unsubscribeUrl = `https://vor7ix.org/api/mailing/unsubscribe?e=${encodeURIComponent(rec.email)}&t=${rec.token}`;
  const { subject, text, html } = buildWelcomeEmail(rec, unsubscribeUrl);
  const fromAddress = getFromAddress(env);
  const replyTo = getReplyTo(env);
  
  const idempotencyKey = `sub:${rec.email}:welcome`;
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  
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
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      const error = data.message || response.statusText || `HTTP ${response.status}`;
      return { sent: false, reason: "api_error", error, status: response.status };
    }
    
    const data = await response.json();
    return { sent: true, messageId: data.id };
  } catch (err) {
    clearTimeout(timeoutId);
    const error = err?.message || String(err);
    return { sent: false, reason: "fetch_error", error };
  }
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function listAll(kv, prefix) {
  const out = [];
  let cursor;
  do {
    const page = await kv.list({ prefix, cursor, limit: 1000 });
    const vals = await Promise.all(page.keys.map((k) => kv.get(k.name, "json")));
    for (const v of vals) if (v) out.push(v);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out;
}

export async function onRequest({ request, env, params }) {
  const kv = env.MAILING;
  if (!kv) return json({ error: "mailing list not configured" }, 503);
  const action = (Array.isArray(params.action) ? params.action[0] : params.action) || "";
  const url = new URL(request.url);

  // ---- subscribe ----
  if (action === "" && request.method === "POST") {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "invalid" }, 400);
    }
    if (body.website) return json({ ok: true });                       // honeypot: bots fill this, humans don't see it
    const email = String(body.email || "").trim().toLowerCase();
    if (email.length < 6 || email.length > 200 || !EMAIL_RE.test(email)) return json({ error: "invalid_email" }, 400);
    if (body.consent !== true) return json({ error: "consent_required" }, 400);

    const key = `sub:${email}`;
    const prev = await kv.get(key, "json");
    const now = new Date().toISOString();
    const rec = {
      email,
      status: "subscribed",
      token: prev?.token || rand(16),
      consentText: CONSENT_TEXT,
      consentAt: now,
      firstSubscribedAt: prev?.firstSubscribedAt || now,
      source: String(body.source || "mailing-page").slice(0, 60),
      ip: request.headers.get("cf-connecting-ip") || "",
      country: request.headers.get("cf-ipcountry") || "",
      ua: (request.headers.get("user-agent") || "").slice(0, 200),
    };
    if (prev && prev.status === "subscribed") return json({ ok: true, already: true });
    await kv.put(key, JSON.stringify(rec));
    await ledger(kv, prev ? "resubscribe" : "subscribe", rec, { consentText: CONSENT_TEXT });
    
    // Send welcome email (fire and forget; failures don't break signup response)
    const sendResult = await sendWelcomeEmail(env, rec);
    if (sendResult.sent) {
      rec.welcome_sent = true;
      rec.welcomeSentAt = new Date().toISOString();
      rec.welcomeMessageId = sendResult.messageId;
      await kv.put(key, JSON.stringify(rec));
      await ledger(kv, "welcome_sent", rec, { messageId: sendResult.messageId });
    } else if (sendResult.reason !== "welcome_disabled" && sendResult.reason !== "api_key_not_set") {
      rec.welcomeError = `${sendResult.reason}: ${sendResult.error || "unknown error"}`;
      await kv.put(key, JSON.stringify(rec));
    }
    
    return json({ ok: true });
  }

  // ---- unsubscribe (link in every email) ----
  if (action === "unsubscribe" && (request.method === "GET" || request.method === "POST")) {
    const email = String(url.searchParams.get("e") || "").trim().toLowerCase();
    const token = String(url.searchParams.get("t") || "");
    const rec = email ? await kv.get(`sub:${email}`, "json") : null;
    if (!rec || !safeEqual(rec.token, token)) return html("Link not valid", "This unsubscribe link is not valid. Reply to any of our emails or contact us and we'll remove you.", 400);
    if (rec.status !== "unsubscribed") {
      rec.status = "unsubscribed";
      rec.unsubscribedAt = new Date().toISOString();
      await kv.put(`sub:${email}`, JSON.stringify(rec));
      await ledger(kv, "unsubscribe", rec);
    }
    return html("You're unsubscribed", "You will not receive any more emails from VOR7IX.");
  }

  // ---- export for the emailing bot ----
  if (action === "export" && request.method === "GET") {
    const auth = request.headers.get("authorization") || "";
    if (!env.ADMIN_TOKEN || !safeEqual(auth, `Bearer ${env.ADMIN_TOKEN}`)) return json({ error: "unauthorized" }, 401);
    if (url.searchParams.get("ledger")) {
      const events = await listAll(kv, "ledger:");
      return json({ count: events.length, events });
    }
    const want = url.searchParams.get("status") || "subscribed";
    const all = await listAll(kv, "sub:");
    const subs = all
      .filter((s) => want === "all" || s.status === want)
      .map((s) => ({ email: s.email, status: s.status, token: s.token, consentAt: s.consentAt, source: s.source,
        unsubscribeUrl: `${url.origin}/api/mailing/unsubscribe?e=${encodeURIComponent(s.email)}&t=${s.token}` }));
    return json({ count: subs.length, subscribers: subs });
  }

  return json({ error: "not_found" }, action === "" || action === "unsubscribe" || action === "export" ? 405 : 404);
}
