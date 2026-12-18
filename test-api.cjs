// Offline logic test for the API functions using a mocked fetch. Run: node scripts/test-api.js
process.env.SANITY_PROJECT_ID = 'p'; process.env.SANITY_DATASET = 'd'; process.env.SANITY_READ_TOKEN = 't'; process.env.QUIZ_SECRET = 's3cret';
const assert = require('node:assert');
const Q = { id: 'q1', prompt: 'P', options: ['a', 'b'], correctIndex: 1, explanation: 'because' };
global.fetch = async (url, opts) => {
  const u = decodeURIComponent(String(url).replace(/\+/g, ' '));
  const ok = (result) => ({ ok: true, status: 200, json: async () => ({ result }) });
  if (u.includes('api.resend.com')) return { ok: true, json: async () => ({}) };
  if (u.includes('accessCode')) return ok(u.includes('"GOOD1234"') ? { _id: 'c1' } : null);
  if (u.includes('_type=="quiz" && published==true]|order')) return ok([{ id: 'z1', title: 'T', subject: 'Nav', count: 1 }]);
  if (u.includes('correctIndex')) return ok({ questions: [Q] });
  if (u.includes('options}')) return ok({ title: 'T', questions: [{ id: 'q1', prompt: 'P', options: ['a', 'b'] }] });
  throw new Error('unexpected ' + u);
};
const mk = (body) => { const r = { code: 0, body: null, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } }; return [{ method: 'POST', body, headers: { 'x-forwarded-for': '1.1.1.' + Math.random() } }, r]; };
(async () => {
  let [q, r] = mk({ code: 'wrong-code' }); await require('../api/quiz-unlock')(q, r); assert.equal(r.code, 401);
  [q, r] = mk({ code: 'good1234' }); await require('../api/quiz-unlock')(q, r); assert.equal(r.code, 200); const token = r.body.token; assert(token);
  [q, r] = mk({ token, quizId: 'z1' }); await require('../api/quiz-start')(q, r);
  assert.equal(r.code, 200); assert(!('correctIndex' in r.body.questions[0]) && !('explanation' in r.body.questions[0]), 'answers must not leak');
  [q, r] = mk({ token: token + 'x', quizId: 'z1' }); await require('../api/quiz-start')(q, r); assert.equal(r.code, 401);
  [q, r] = mk({ token, quizId: 'z1', answers: { q1: 1 } }); await require('../api/quiz-submit')(q, r); assert.equal(r.body.score, 1);
  [q, r] = mk({ token, quizId: 'z1', answers: { q1: 0 } }); await require('../api/quiz-submit')(q, r); assert.equal(r.body.score, 0);
  const { sign } = require('../api/_lib'); const old = sign({ c: 'x', exp: Date.now() - 1 });
  [q, r] = mk({ token: old, quizId: 'z1' }); await require('../api/quiz-start')(q, r); assert.equal(r.code, 401);
  // contact
  const good = { name: 'Ann', email: 'a@b.co', subject: 'Hello', message: 'A long enough message' };
  [q, r] = mk({ ...good, email: 'bad' }); await require('../api/contact')(q, r); assert.equal(r.code, 400);
  [q, r] = mk(good); await require('../api/contact')(q, r); assert.equal(r.code, 503, 'no key -> not configured');
  process.env.RESEND_API_KEY = 'k'; [q, r] = mk(good); await require('../api/contact')(q, r); assert.equal(r.code, 200);
  [q, r] = mk({ ...good, website: 'spam' }); await require('../api/contact')(q, r); assert.equal(r.code, 200);
  // unconfigured quiz
  delete process.env.QUIZ_SECRET; [q, r] = mk({ code: 'good1234' }); await require('../api/quiz-unlock')(q, r); assert.equal(r.code, 503);
  console.log('API logic tests passed');
})().catch((e) => { console.error(e); process.exit(1); });
