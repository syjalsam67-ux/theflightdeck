// POST /api/quiz-submit {token, quizId, answers:{questionId:index}} -> score + per-question result.
// Answers are only revealed here, after the student has submitted.
const { sanityConfigured, sanityQuery, verify, guard } = require('./_lib');

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  if (!sanityConfigured()) return res.status(503).json({ error: 'not_configured' });
  const { token, quizId, answers } = req.body || {};
  if (!verify(token)) return res.status(401).json({ error: 'auth' });
  try {
    const quiz = await sanityQuery(
      `*[_type=="quiz" && _id==$id && published==true][0]{"questions":questions[]->{"id":_id,correctIndex,explanation}}`, { id: String(quizId) });
    if (!quiz) return res.status(404).json({ error: 'not_found' });
    const given = answers && typeof answers === 'object' ? answers : {};
    const qs = (quiz.questions || []).filter(Boolean);
    const results = qs.map((q) => ({ id: q.id, correct: given[q.id] === q.correctIndex, correctIndex: q.correctIndex, explanation: q.explanation || '' }));
    res.status(200).json({ score: results.filter((r) => r.correct).length, total: qs.length, results });
  } catch { res.status(502).json({ error: 'upstream' }); }
};
