// Shared helpers for the serverless functions (Vercel, Node runtime).
const crypto = require('node:crypto');

const env = (k) => process.env[k] || '';
const sanityConfigured = () => !!(env('SANITY_PROJECT_ID') && env('SANITY_DATASET') && env('SANITY_READ_TOKEN') && env('QUIZ_SECRET'));

async function sanityQuery(groq, params = {}) {
  const qs = new URLSearchParams({ query: groq });
  for (const [k, v] of Object.entries(params)) qs.set('$' + k, JSON.stringify(v));
  const url = `https://${env('SANITY_PROJECT_ID')}.api.sanity.io/v2024-01-01/data/query/${env('SANITY_DATASET')}?${qs}`;
  const r = await fetch(url, { headers: { Authorization: `Bearer ${env('SANITY_READ_TOKEN')}` } });
  if (!r.ok) throw new Error('sanity_' + r.status);
  return (await r.json()).result;
}

// Stateless signed token: base64url(payload).base64url(hmac)
const b64 = (b) => Buffer.from(b).toString('base64url');
function sign(payload) {
  const body = b64(JSON.stringify(payload));
  const mac = crypto.createHmac('sha256', env('QUIZ_SECRET')).update(body).digest('base64url');
  return `${body}.${mac}`;
}
function verify(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const good = crypto.createHmac('sha256', env('QUIZ_SECRET')).update(body).digest('base64url');
  const a = Buffer.from(mac), b = Buffer.from(good);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
}

// Best-effort throttle. Serverless instances don't share memory, so for strong
// protection also enable Vercel's firewall / rate limiting (see README).
const hits = new Map();
function throttled(key, max = 8, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now); hits.set(key, list);
  return list.length > max;
}
const ip = (req) => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';

function guard(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return false; }
  return true;
}
module.exports = { env, sanityConfigured, sanityQuery, sign, verify, throttled, ip, guard };
