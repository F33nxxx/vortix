// Shared welcome email template builder
// Used by both the Pages Function (functions/api/mailing/[[action]].js) 
// and the cron Worker (workers/mailer/index.js)

const ORIGIN = "https://vor7ix.org";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function buildWelcomeEmail(rec, unsubscribeUrl) {
  // Approved subject and body from the welcome_email_vor7ix_draft_20261204.md
  const subject = "You're in! Welcome to the Gungnir Trade crew";
  
  // Plain text version
  const text = [
    "Hey there, welcome aboard!",
    "",
    "Thanks for joining the Gungnir Trade mailing list. We're really glad you're here. Gungnir Trade is an AI trading agent you run on your own exchange accounts, with your own keys and your own limits, and we built it to be honest about what a bot can and can't do.",
    "",
    "Here's where to start:",
    "- Meet Gungnir Trade: https://vor7ix.org/gungnir/",
    "- Try the Free 30-day Demo (paper mode, $0 charged today): https://vor7ix.org/demo.html",
    "- See pricing: https://vor7ix.org/gungnir/#pricing",
    "- Member login: https://vor7ix.org/app/login.html",
    "- Visit the home base: https://vor7ix.org",
    "",
    "What you'll get from us: launch news, product updates, and new offers now and then. We won't spam you.",
    "",
    "Need a hand? We're real people and happy to help:",
    "- Call customer service: +1 645-999-1772",
    "- Telegram support: https://t.me/Joatsupport",
    "- Join the Gungnir Trade room on Telegram: https://t.me/+bNcKc5QYFd40Mjdh",
    "- Contact page: https://vor7ix.org/contact.html",
    "- Or just reply to this email",
    "",
    "One promise: we will never ask for your API keys, passwords, seed phrases, or money by email or phone. If anyone does, it isn't us.",
    "",
    "Welcome to the crew,",
    "The Gungnir Trade team at VOR7IX",
    "",
    "Risk disclosure: Gungnir Trade is research and paper-trading software. It has no proven edge after fees, trading can lose money, including all the money in your account, and nothing here is financial, investment, legal, or tax advice.",
    "",
    `Unsubscribe: ${unsubscribeUrl}`,
    "Contact: Jackdonovan@vor7ix.org",
    "[POSTAL ADDRESS - awaiting compliance info]",
    "Terms: https://vor7ix.org/terms.html | Privacy: https://vor7ix.org/privacy.html",
  ].join("\n");

  // HTML version
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(subject)}</title>
  <style>
    body { margin: 0; padding: 0; background: #0b0d10; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; color: #e7e9ec; }
    table { border-collapse: collapse; }
    a { color: #d6aa3e; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0b0d10">
    <tr>
      <td align="center" style="padding: 24px 12px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width: 560px; background: #121519; border: 1px solid #242a32; border-radius: 10px;">
          <!-- Header -->
          <tr>
            <td style="padding: 28px 28px 8px; text-align: center;">
              <div style="font: 800 26px Georgia, serif; letter-spacing: 0.14em; color: #d6aa3e;">VOR7IX</div>
              <div style="font-size: 11px; letter-spacing: 0.4em; color: #8b94a1; margin-top: 4px;">GUNGNIR TRADE</div>
            </td>
          </tr>
          
          <!-- Body -->
          <tr>
            <td style="padding: 12px 28px 4px;">
              <h1 style="margin: 0 0 12px; font-size: 20px; font-weight: 700; color: #fff;">Hey there, welcome aboard!</h1>
              
              <p style="margin: 0 0 12px; line-height: 1.55; color: #e7e9ec;">Thanks for joining the Gungnir Trade mailing list. We're really glad you're here. Gungnir Trade is an AI trading agent you run on your own exchange accounts, with your own keys and your own limits, and we built it to be honest about what a bot can and can't do.</p>
              
              <h2 style="margin: 16px 0 8px; font-size: 16px; font-weight: 700; color: #fff;">Here's where to start:</h2>
              <ul style="margin: 0 0 12px; padding-left: 24px; color: #e7e9ec;">
                <li style="margin-bottom: 4px;"><a href="https://vor7ix.org/gungnir/">Meet Gungnir Trade</a></li>
                <li style="margin-bottom: 4px;"><a href="https://vor7ix.org/demo.html">Try the Free 30-day Demo</a> (paper mode, $0 charged today)</li>
                <li style="margin-bottom: 4px;"><a href="https://vor7ix.org/gungnir/#pricing">See pricing</a></li>
                <li style="margin-bottom: 4px;"><a href="https://vor7ix.org/app/login.html">Member login</a></li>
                <li><a href="https://vor7ix.org">Visit the home base</a></li>
              </ul>
              
              <p style="margin: 0 0 12px; line-height: 1.55; color: #e7e9ec;"><strong>What you'll get from us:</strong> launch news, product updates, and new offers now and then. We won't spam you.</p>
              
              <h2 style="margin: 16px 0 8px; font-size: 16px; font-weight: 700; color: #fff;">Need a hand? We're real people and happy to help:</h2>
              <ul style="margin: 0 0 12px; padding-left: 24px; color: #e7e9ec;">
                <li style="margin-bottom: 4px;">Call customer service: <strong>+1 645-999-1772</strong></li>
                <li style="margin-bottom: 4px;"><a href="https://t.me/Joatsupport">Telegram support</a></li>
                <li style="margin-bottom: 4px;"><a href="https://t.me/+bNcKc5QYFd40Mjdh">Join the Gungnir Trade room on Telegram</a></li>
                <li style="margin-bottom: 4px;"><a href="https://vor7ix.org/contact.html">Contact page</a></li>
                <li>Or just reply to this email</li>
              </ul>
              
              <p style="margin: 12px 0; padding: 12px; background: #0b0d10; border-left: 3px solid #d6aa3e; color: #e7e9ec; font-size: 14px;">
                <strong>One promise:</strong> we will never ask for your API keys, passwords, seed phrases, or money by email or phone. If anyone does, it isn't us.
              </p>
              
              <p style="margin: 12px 0 0; color: #e7e9ec;">Welcome to the crew,<br><strong>The Gungnir Trade team at VOR7IX</strong></p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="padding: 14px 28px 24px; border-top: 1px solid #242a32; font-size: 12px; color: #8b94a1;">
              <p style="margin: 0 0 8px;"><strong>Risk disclosure:</strong> Gungnir Trade is research and paper-trading software. It has no proven edge after fees, trading can lose money, including all the money in your account, and nothing here is financial, investment, legal, or tax advice.</p>
              
              <p style="margin: 8px 0;"><a href="${esc(unsubscribeUrl)}">Unsubscribe</a> &nbsp;|&nbsp; Contact: <a href="mailto:Jackdonovan@vor7ix.org">Jackdonovan@vor7ix.org</a></p>
              
              <p style="margin: 8px 0; color: #666;">[POSTAL ADDRESS - awaiting compliance info]</p>
              
              <p style="margin: 8px 0;"><a href="https://vor7ix.org/terms.html">Terms</a> &nbsp;|&nbsp; <a href="https://vor7ix.org/privacy.html">Privacy</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

export function getFromAddress(env) {
  // Allow configuration via env, default to VOR7IX <welcome@vor7ix.org>
  const from = env.WELCOME_FROM || "VOR7IX <welcome@vor7ix.org>";
  return from;
}

export function getReplyTo(env) {
  // Allow configuration via env, default to jackdonovan@vor7ix.org
  const replyTo = env.WELCOME_REPLY_TO || "jackdonovan@vor7ix.org";
  return replyTo;
}
