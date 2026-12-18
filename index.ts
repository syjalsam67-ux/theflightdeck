import { defineField, defineType } from 'sanity'

const subjects = [
  { title: 'Air Navigation', value: 'air-navigation' },
  { title: 'Aviation Meteorology', value: 'aviation-meteorology' },
  { title: 'Air Regulations', value: 'air-regulations' },
  { title: 'Technical General', value: 'technical-general' },
  { title: 'Radio Telephony (RTR)', value: 'radio-telephony' },
  { title: 'Aviation Fundamentals', value: 'aviation-fundamentals' },
]

// Public: shown on the site (Latest content + subject pages)
export const article = defineType({
  name: 'article', title: 'Article', type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'title' }, validation: (r) => r.required() }),
    defineField({ name: 'category', type: 'string', options: { list: subjects }, validation: (r) => r.required() }),
    defineField({ name: 'excerpt', type: 'text', rows: 3 }),
    defineField({ name: 'publishedAt', type: 'datetime' }),
    defineField({ name: 'body', type: 'array', of: [{ type: 'block' }, { type: 'image' }] }),
  ],
})

// Public: DGCA resource lists and PDFs
export const resource = defineType({
  name: 'resource', title: 'Study resource', type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'subject', type: 'string', options: { list: subjects }, validation: (r) => r.required() }),
    defineField({ name: 'type', type: 'string', options: { list: ['PDF', 'Notes', 'Link', 'Video'] } }),
    defineField({ name: 'description', type: 'string' }),
    defineField({ name: 'file', title: 'Upload a PDF', type: 'file' }),
    defineField({ name: 'url', title: 'Or an external link', type: 'url' }),
  ],
})

// PRIVATE (keep the dataset private): quiz content and codes
export const question = defineType({
  name: 'question', title: 'Question', type: 'document',
  fields: [
    defineField({ name: 'prompt', type: 'text', rows: 3, validation: (r) => r.required() }),
    defineField({ name: 'subject', type: 'string', options: { list: subjects } }),
    defineField({ name: 'options', type: 'array', of: [{ type: 'string' }], validation: (r) => r.required().min(2).max(6) }),
    defineField({ name: 'correctIndex', title: 'Correct option number (first option = 0)', type: 'number', validation: (r) => r.required().integer().min(0) }),
    defineField({ name: 'explanation', type: 'text', rows: 3 }),
  ],
})
export const quiz = defineType({
  name: 'quiz', title: 'Quiz', type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'subject', type: 'string', options: { list: subjects } }),
    defineField({ name: 'questions', type: 'array', of: [{ type: 'reference', to: [{ type: 'question' }] }] }),
    defineField({ name: 'published', type: 'boolean', initialValue: false }),
  ],
})
export const accessCode = defineType({
  name: 'accessCode', title: 'Access code', type: 'document',
  fields: [
    defineField({ name: 'label', title: 'Who is this for?', type: 'string' }),
    defineField({ name: 'code', title: 'Code (UPPERCASE, at least 8 characters)', type: 'string', validation: (r) => r.required().min(8).regex(/^[A-Z0-9-]+$/, 'Use capital letters, numbers and dashes') }),
    defineField({ name: 'active', type: 'boolean', initialValue: true }),
    defineField({ name: 'expiresAt', type: 'datetime' }),
  ],
})
export const schemaTypes = [article, resource, question, quiz, accessCode]
