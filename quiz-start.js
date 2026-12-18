// POST /api/quiz-start {token, quizId} -> questions WITHOUT answers or explanations.
const { sanityConfigured, sanityQuery, verify, guard } = require('./_lib');

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  if (!sanityConfigured()) return res.status(503).json({ error: 'not_configured' });
  const { token, quizId } = req.body || {};
  if (!verify(token)) return res.status(401).json({ error: 'auth' });
  try {
    const quiz = await sanityQuery(
      `*[_type=="quiz" && _id==$id && published==true][0]{title,"questions":questions[]->{"id":_id,prompt,options}}`, { id: String(quizId) });
    if (!quiz) return res.status(404).json({ error: 'not_found' });
    res.status(200).json({ title: quiz.title, questions: (quiz.questions || []).filter(Boolean) });
  } catch { res.status(502).json({ error: 'upstream' }); }
};
