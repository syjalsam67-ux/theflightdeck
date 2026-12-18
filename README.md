# The Flight Deck: site, CMS and deployment guide

A static, fast, SEO-friendly website (built with `node build.mjs`) plus small serverless functions for the contact form and the access-code quiz area. Content comes from Sanity. Nothing below is live until you complete the steps; the site tells visitors honestly when a service is not connected.

## What is built
- 22 pages: Home, Learn hub (search + subject filters) + 6 subject pages, DGCA hub (overview, strategies, FAQ) + 5 subject pages, Aviation Careers, Community, About, Contact, Practice (access code), Privacy, Terms, 404. Sitemap and robots.txt are generated.
- Logo is used unaltered in navbar, footer and favicon. Colours and type come from the logo (navy `#051D49`).
- Respects reduced-motion; keyboard and screen-reader friendly; no horizontal overflow tested at desktop, tablet and phone widths.

## What is NOT connected yet
| Feature | Status | To switch it on |
|---|---|---|
| Contact form email | Shows "not sent / not connected" message | Step 3 (Resend) |
| Practice quizzes | Shows "not connected" message | Step 4 (Sanity) |
| Articles / DGCA resources | Empty states shown | Step 4, then publish content |
| Individual article pages | Not built | Next milestone (cards link to `#` for now) |
| Hero photograph | Using a flight-path graphic | Add a photo you own or license |

## Deployment (about 20 minutes)
1. **GitHub**: create a free account, make a repo, upload this folder.
2. **Vercel** (free Hobby tier): vercel.com > Add New Project > import the repo. Settings are read from `vercel.json`.
3. **Contact form**: create a free Resend account (resend.com), create an API key. In Vercel > Settings > Environment Variables add `RESEND_API_KEY`. Optional: `CONTACT_TO` (defaults to theflightdeck.in@outlook.com). Until you verify your domain in Resend, emails send from `onboarding@resend.dev`, and Resend only lets that sender deliver to the account owner's own email, so verify theflightdeck.in in Resend (DNS records) and set `CONTACT_FROM` e.g. `The Flight Deck <hello@theflightdeck.in>`.
4. **Sanity CMS** (free plan is enough to start):
   - `cd sanity && npm install`, then `npx sanity init --project-plan free` and choose a **private** dataset (e.g. `production`). Set `SANITY_STUDIO_PROJECT_ID` and `SANITY_STUDIO_DATASET`.
   - `npx sanity deploy` puts the editing Studio online at a `*.sanity.studio` address.
   - Create a **read token** (manage.sanity.io > API > Tokens, Viewer role).
   - In Vercel add: `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_READ_TOKEN`, and `QUIZ_SECRET` (a long random string, e.g. `openssl rand -hex 32`).
   - **Auto-publish**: in Vercel create a Deploy Hook; in Sanity > API > Webhooks call it when content is published. Every publish then rebuilds the site (about a minute).
5. **Domain**: Vercel > Project > Domains > add `theflightdeck.in`. Vercel shows the DNS records (an A record for the root domain, and CNAME for `www`). Add them where you bought the domain. HTTPS is automatic.

## Adding content (no code)
In the Studio: **Article** (title, subject, excerpt), **Study resource** (pick subject, upload a PDF or paste a link). Publish, and after the rebuild it appears on the Learn and DGCA pages.

## Quizzes with access codes: how it works
1. In the Studio, create **Questions** (options + correct option number + explanation), group them in a **Quiz** and tick *published*.
2. Create **Access codes** (uppercase, 8+ characters). You can switch a code off or set an expiry date at any time.
3. A student enters a code on `/practice`. The server checks it and returns a signed 6-hour session token and the quiz list.
4. Questions are sent **without** answers. Answers and explanations are only returned when the student submits, scored on the server.
- Quiz content is never written into the website files and never fetched at build time.
- Keep the Sanity dataset **private**; otherwise anyone could read questions and answers directly.
- Limits to know: codes are shared secrets (anyone with a code can use it). Failed-attempt throttling in the function is best-effort only (serverless instances do not share memory); turn on Vercel's Firewall rate limiting for `/api/*` for stronger protection. Scores are not saved anywhere; accounts and progress tracking are a future phase.

## Costs (check current pricing)
Vercel Hobby, Sanity Free and Resend Free cover a small site. The domain renewal is the only certain recurring cost. Vercel's Hobby plan is for non-commercial use; if the platform starts earning money, use a paid plan.

## Local use
`npm run build` writes the site to `dist/`. `npm test` runs offline tests of the quiz and contact logic. Content files live in `content/` (categories, careers, site links).

## Legal
Privacy and Terms pages are plain-language drafts. Have them reviewed before relying on them.
