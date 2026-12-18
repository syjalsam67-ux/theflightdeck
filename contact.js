// POST /api/contact  -> sends the message by email via Resend.
// Needs env: RESEND_API_KEY. Optional: CONTACT_TO (default below), CONTACT_FROM.
const { env, throttled, ip, guard } = require('./_lib');

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  if (b.website) return res.status(200).json({ ok: true }); // honeypot: pretend success to bots
  const name = String(b.name || '').trim(), email = String(b.email || '').trim();
  const subject = String(b.subject || '').trim(), message = String(b.message || '').trim();
  const valid = name.length >= 2 && name.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 200
    && subject.length >= 3 && subject.length <= 150 && message.length >= 10 && message.length <= 5000;
  if (!valid) return res.status(400).json({ error: 'invalid' });
  if (!env('RESEND_API_KEY')) return res.status(503).json({ error: 'not_configured' });
  if (throttled('c:' + ip(req), 5)) return res.status(429).json({ error: 'rate' });

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env('CONTACT_FROM') || 'The Flight Deck <onboarding@resend.dev>',
      to: [env('CONTACT_TO') || 'theflightdeck.in@outlook.com'],
      reply_to: email,
      subject: `[Website] ${subject}`,
      text: `From: ${name} <${email}>\n\n${message}`,
    }),
  }).catch(() => null);
  if (!r || !r.ok) return res.status(502).json({ error: 'send_failed' });
  res.status(200).json({ ok: true });
};
