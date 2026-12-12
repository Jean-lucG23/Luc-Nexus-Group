'use strict';
/**
 * Luc Nexus Group: automatic confirmation email (Netlify Function).
 *   GET  /.netlify/functions/send-confirmation?token=1   -> short-lived signed token for the form
 *   POST /.netlify/functions/send-confirmation           -> emails the visitor a copy of what they submitted
 *   GET  /.netlify/functions/send-confirmation?test=1    -> sends a test mail to support@ and shows the result (delete when done)
 *
 * Settings come from Netlify environment variables (Site configuration > Environment variables):
 *   SMTP_PASS   (required) password of the support@lucnexusgroup.com mailbox
 *   SMTP_HOST   (default mail.lucnexusgroup.com)  your mailbox provider's outgoing (SMTP) server
 *   SMTP_PORT   (default 465)                     465 = SSL, 587 = STARTTLS
 *   SMTP_USER   (default support@lucnexusgroup.com)
 *   SMTP_ALLOW_INSECURE_TLS  set to 1 only if the server's certificate name does not match SMTP_HOST
 *   TOKEN_SECRET (optional) any long random string
 */
const crypto = require('crypto');
const dns = require('dns').promises;
const nodemailer = require('nodemailer');

const SITE_HOST   = 'lucnexusgroup.com';
const FROM_EMAIL  = 'support@lucnexusgroup.com';
const REPLY_EMAIL = 'support@lucnexusgroup.com';
const PHONE_TEXT  = '+27 (82) 472 0050';
const LOGO_URL    = 'https://lucnexusgroup.com/assets/email-logo.png';
const SERVICES = [
  'Basic Network Troubleshooting', 'Basic Connectivity Check', 'Device Configuration Support',
  'Network Assessment & Design', 'Network Implementation or Deployment',
  'Network Security, Optimization, & Cloud Integration', 'Web Studio: Website Design & Digital Presence', 'Discovery call'
];

const env = process.env;
const SECRET = env.TOKEN_SECRET || crypto.createHash('sha256').update('lng-token:' + (env.SMTP_PASS || '')).digest('hex');

const json = (code, obj) => ({
  statusCode: code,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  body: JSON.stringify(obj)
});

// ---- small in-memory limiter (per warm function instance; best effort) ----
const buckets = new Map();
function hit(key, winSec, max) {
  const now = Date.now(), win = winSec * 1000;
  const arr = (buckets.get(key) || []).filter(x => now - x < win);
  const ok = arr.length < max;
  if (ok) arr.push(now);
  buckets.set(key, arr);
  if (buckets.size > 5000) buckets.clear();
  return ok;
}
const usedTokens = new Set();

const sign = t => crypto.createHmac('sha256', SECRET).update(String(t)).digest('hex');
function safeEq(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
const clean = (v, max) => String(v == null ? '' : v).trim().replace(/[\r\n\t]+/g, ' ').slice(0, max);
const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');

async function domainOk(dom) {
  try { const mx = await dns.resolveMx(dom); if (mx && mx.length) return true; }
  catch (e) { if (e.code !== 'ENOTFOUND' && e.code !== 'ENODATA') return true; }
  try { const a = await dns.resolve4(dom); return a.length > 0; }
  catch (e) { return !(e.code === 'ENOTFOUND' || e.code === 'ENODATA'); }
}

function sast() {
  const parts = {};
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
    .formatToParts(new Date()).forEach(p => { parts[p.type] = p.value; });
  return { text: `${parts.day} ${parts.month} ${parts.year}, ${parts.hour}:${parts.minute} (SAST)`, ymd: new Date().toISOString().slice(2, 10).replace(/-/g, '') };
}

function makeTransport(insecure) {
  const port = parseInt(env.SMTP_PORT || '465', 10);
  return nodemailer.createTransport({
    host: env.SMTP_HOST || ('mail.' + SITE_HOST),
    port,
    secure: port === 465,
    auth: { user: env.SMTP_USER || FROM_EMAIL, pass: env.SMTP_PASS },
    tls: insecure ? { rejectUnauthorized: false } : undefined,
    connectionTimeout: 6000, greetingTimeout: 6000, socketTimeout: 9000
  });
}
const CERT_ERRORS = ['ERR_TLS_CERT_ALTNAME_INVALID', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'CERT_HAS_EXPIRED', 'ESOCKET'];

async function deliver(mail) {
  try { return await makeTransport(false).sendMail(mail); }
  catch (e) {
    if (env.SMTP_ALLOW_INSECURE_TLS === '1' && (CERT_ERRORS.includes(e.code) || /certificate|altname/i.test(e.message || ''))) {
      return await makeTransport(true).sendMail(mail);
    }
    throw e;
  }
}
const errInfo = e => ({ code: e.code || '', command: e.command || '', response: String(e.response || '').slice(0, 200), message: String(e.message || '').slice(0, 200) });

async function testMail() {
  if (!hit('test', 3600, 8)) return json(429, { ok: false, error: 'rate' });
  const out = { host: env.SMTP_HOST || ('mail.' + SITE_HOST), port: parseInt(env.SMTP_PORT || '465', 10), user: env.SMTP_USER || FROM_EMAIL, passwordSet: !!env.SMTP_PASS, sendingTestTo: FROM_EMAIL };
  if (!env.SMTP_PASS) { out.result = 'FAILED: environment variable SMTP_PASS is not set in Netlify (or the site was not redeployed after adding it).'; return json(200, out); }
  try {
    await deliver({
      from: `"Luc Nexus Group" <${FROM_EMAIL}>`, to: FROM_EMAIL, subject: 'Luc Nexus Group email test',
      text: "This is a test message from your website's email system. If you can read this, sending works."
    });
    out.result = 'SUCCESS: the mail server accepted the test message. Check the support@lucnexusgroup.com inbox.';
  } catch (e) { out.result = 'FAILED'; out.error = errInfo(e); }
  return json(200, out);
}

exports.handler = async (event) => {
  const method = event.httpMethod;
  const q = event.queryStringParameters || {};
  const hd = event.headers || {};

  if (method === 'GET' && q.token) { const t = Math.floor(Date.now() / 1000); return json(200, { t, s: sign(t) }); }
  if (method === 'GET' && q.test) return testMail();
  if (method !== 'POST') return json(405, { ok: false, error: 'method' });

  // Only accept browser requests coming from our own site
  const origin = hd.origin || hd.referer || '';
  let host = '';
  try { host = new URL(origin).hostname.toLowerCase(); } catch (_) {}
  const hostOk = host === SITE_HOST || host === 'www.' + SITE_HOST || host.endsWith('.netlify.app');
  if (!origin || !hostOk) return json(403, { ok: false, error: 'origin' });

  const ip = hd['x-nf-client-connection-ip'] || hd['client-ip'] || (hd['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!hit('ip' + ip, 3600, 30)) return json(429, { ok: false, error: 'rate' });

  const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : (event.body || '');
  const p = new URLSearchParams(raw);
  const g = k => p.get(k) || '';

  const name    = clean(g('name'), 120);
  const email   = clean(g('email'), 190);
  const country = clean(g('country_name'), 80);
  const code    = clean(g('country_code'), 8);
  const phone   = clean(g('phone'), 40);
  let   service = clean(g('service_required'), 120);
  let   message = g('message').replace(/\r/g, '').trim().slice(0, 4000);
  const slot    = clean(g('preferred_slot'), 200);

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(422, { ok: false, error: 'invalid' });
  if (g('_gotcha') !== '') return json(200, { ok: true });          // honeypot: pretend success

  const t = parseInt(g('t'), 10) || 0, s = g('s'), age = Math.floor(Date.now() / 1000) - t;
  if (t < 1 || !safeEq(sign(t), s) || age < 3 || age > 7200) return json(403, { ok: false, error: 'token' });
  if (usedTokens.has(s)) return json(403, { ok: false, error: 'token' });
  usedTokens.add(s); if (usedTokens.size > 5000) usedTokens.clear();
  if ((message.match(/https?:\/\/|www\./gi) || []).length > 2) return json(422, { ok: false, error: 'links' });
  if (!(await domainOk(email.split('@').pop()))) return json(422, { ok: false, error: 'domain' });
  if (!hit('em' + email.toLowerCase(), 86400, 15) || !hit('all', 86400, 300)) return json(429, { ok: false, error: 'rate' });
  if (!env.SMTP_PASS) { console.error('Luc Nexus: SMTP_PASS environment variable is not set'); return json(500, { ok: false, error: 'config', detail: 'SMTP_PASS not set' }); }
  if (!SERVICES.includes(service)) service = 'Not specified';

  const booking = clean(g('request_type'), 40) !== '' || slot !== '';
  const what = booking ? 'discovery call booking request' : 'consultation request';
  const now = sast();
  const ref = 'LNG-' + now.ymd + '-' + crypto.randomBytes(3).toString('hex').slice(0, 5).toUpperCase();
  const first = name.split(' ')[0];
  message = message.replace(/(https?:\/\/|www\.)\S+/gi, '[link removed]').trim() || '(No message provided)';

  let rows = [
    ['Reference', ref], ['Full name', name], ['Email address', email],
    ['Country / region', country || 'Not specified'], ['Phone number', (code + ' ' + phone).trim()],
    ['Service required', service], ['Submitted', now.text]
  ];
  if (slot) rows.unshift(['Preferred call time', slot]);

  let text = `Hi ${first},\n\nThank you for contacting Luc Nexus Group. We have received your ${what} and will be in touch soon.\n\nWHAT YOU SUBMITTED\n------------------\n`;
  rows.forEach(([k, v]) => { text += `${k}: ${v}\n`; });
  text += `\nProject details / message:\n${message}\n\nNeed to add something? Simply reply to this email, or reach us on WhatsApp / phone: ${PHONE_TEXT}\n\nKind regards,\nLuc Nexus Group\nBegin Your Transformation\nhttps://${SITE_HOST}\n`;

  const tr = rows.map(([k, v]) =>
    '<tr><td style="padding:10px 14px;border-bottom:1px solid #1f293d;color:#8fa3c4;font-size:12px;text-transform:uppercase;letter-spacing:.06em;width:38%;vertical-align:top">' + esc(k) +
    '</td><td style="padding:10px 14px;border-bottom:1px solid #1f293d;color:#f1f5f9;font-size:14px;vertical-align:top">' + esc(v) + '</td></tr>').join('');
  const html = '<!DOCTYPE html><html><body style="margin:0;padding:0;background:#060a14;font-family:Segoe UI,Helvetica,Arial,sans-serif">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#060a14;padding:24px 12px"><tr><td align="center">'
    + '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#0a0f1d;border:1px solid #1f293d;border-radius:16px;overflow:hidden">'
    + '<tr><td align="center" style="padding:32px 24px 8px;background:#0a0f1d"><img src="' + LOGO_URL + '" width="84" height="80" alt="Luc Nexus Group" style="display:block;border-radius:50%;border:1px solid #0e7490"></td></tr>'
    + '<tr><td align="center" style="padding:8px 24px 0"><div style="color:#22d3ee;font-size:12px;letter-spacing:.2em;text-transform:uppercase;font-weight:600">Luc Nexus Group</div></td></tr>'
    + '<tr><td style="padding:20px 32px 4px"><h1 style="margin:0;color:#ffffff;font-size:24px;line-height:1.3">' + (booking ? 'Booking request received, ' : 'Request received, ') + esc(first) + '.</h1></td></tr>'
    + '<tr><td style="padding:8px 32px 20px;color:#cbd5e1;font-size:15px;line-height:1.65">Thank you for contacting Luc Nexus Group. We have received your ' + what + ' and <strong style="color:#ffffff">we will be in touch soon</strong>. Here is a copy of what you submitted:</td></tr>'
    + '<tr><td style="padding:0 32px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#111827;border:1px solid #1f293d;border-radius:12px">' + tr + '</table></td></tr>'
    + '<tr><td style="padding:18px 32px 0"><div style="color:#8fa3c4;font-size:12px;text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px">Project details / message</div>'
    + '<div style="background:#111827;border:1px solid #1f293d;border-radius:12px;padding:14px;color:#f1f5f9;font-size:14px;line-height:1.6">' + esc(message).replace(/\n/g, '<br>') + '</div></td></tr>'
    + '<tr><td style="padding:24px 32px 8px;color:#cbd5e1;font-size:14px;line-height:1.65">Need to add something? Just reply to this email, or reach us on WhatsApp or phone at <a href="https://wa.me/27824720050" style="color:#22d3ee;text-decoration:none">' + PHONE_TEXT + '</a>.</td></tr>'
    + '<tr><td style="padding:16px 32px 32px;color:#cbd5e1;font-size:14px">Kind regards,<br><strong style="color:#ffffff">Luc Nexus Group</strong><br><span style="color:#22d3ee;font-size:12px">Begin Your Transformation</span></td></tr>'
    + '<tr><td align="center" style="padding:16px;background:#060a14;border-top:1px solid #1f293d;color:#64748b;font-size:12px"><a href="https://' + SITE_HOST + '" style="color:#64748b;text-decoration:none">' + SITE_HOST + '</a> &middot; Serving South Africa &amp; international clients</td></tr>'
    + '</table></td></tr></table></body></html>';

  try {
    await deliver({
      from: `"Luc Nexus Group" <${FROM_EMAIL}>`, to: email, replyTo: `"Luc Nexus Group" <${REPLY_EMAIL}>`,
      subject: (booking ? 'We have received your discovery call request' : 'We have received your consultation request') + ' [' + ref + '] | Luc Nexus Group',
      text, html, headers: { 'X-Auto-Response-Suppress': 'OOF, AutoReply' }
    });
    return json(200, { ok: true });
  } catch (e) {
    console.error('Luc Nexus confirmation mail failed:', JSON.stringify(errInfo(e)));
    return json(500, { ok: false, error: 'mail', detail: e.responseCode ? String(e.responseCode) : (e.code || 'send failed') });
  }
};
