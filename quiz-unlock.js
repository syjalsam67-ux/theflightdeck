// POST /api/quiz-unlock {code} -> {token, quizzes[]} if the code is valid, active and unexpired.
const { sanityConfigured, sanityQuery, sign, throttled, ip, guard } = require('./_lib');

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  if (!sanityConfigured()) return res.status(503).json({ error: 'not_configured' });
  if (throttled('u:' + ip(req))) return res.status(429).json({ error: 'rate' });
  const code = String((req.body || {}).code || '').trim().toUpperCase();
  if (code.length < 4 || code.length > 64) return res.status(401).json({ error: 'invalid' });
  try {
    const hit = await sanityQuery(
      `*[_type=="accessCode" && code==$code && active==true && (!defined(expiresAt) || expiresAt>now())][0]{_id}`, { code });
    if (!hit) return res.status(401).json({ error: 'invalid' });
    const quizzes = await sanityQuery(
      `*[_type=="quiz" && published==true]|order(title asc){"id":_id,title,subject,"count":count(questions)}`);
    res.status(200).json({ token: sign({ c: hit._id, exp: Date.now() + 6 * 3600 * 1000 }), quizzes });
  } catch { res.status(502).json({ error: 'upstream' }); }
};
