// Pulls PUBLISHED articles and resources from Sanity into content/*.json before the site build.
// Skips quietly if Sanity is not configured. Quiz data is never fetched here (it stays server-side).
import fs from 'node:fs';
const { SANITY_PROJECT_ID: id, SANITY_DATASET: ds = 'production', SANITY_READ_TOKEN: token } = process.env;
if (!id) { console.log('Sanity not configured: keeping local content files.'); process.exit(0); }
const q = async (groq) => {
  const r = await fetch(`https://${id}.api.sanity.io/v2024-01-01/data/query/${ds}?query=${encodeURIComponent(groq)}`, token ? { headers: { Authorization: `Bearer ${token}` } } : {});
  if (!r.ok) throw new Error(`Sanity ${r.status}`);
  return (await r.json()).result;
};
const cats = JSON.parse(fs.readFileSync('content/categories.json', 'utf8'));
const name = Object.fromEntries(cats.map((c) => [c.slug, c.name]));
const articles = (await q(`*[_type=="article" && defined(slug.current)]|order(publishedAt desc){title,"slug":slug.current,category,excerpt,publishedAt}`))
  .map((a) => ({ title: a.title, excerpt: a.excerpt, category: name[a.category] || '', categorySlug: a.category, url: '#' /* article pages: next milestone */ }));
const resources = (await q(`*[_type=="resource"]{title,subject,type,description,"url":coalesce(file.asset->url,url)}`)).filter((r) => r.url);
fs.writeFileSync('content/articles.json', JSON.stringify(articles, null, 2));
fs.writeFileSync('content/resources.json', JSON.stringify(resources, null, 2));
console.log(`Synced ${articles.length} articles and ${resources.length} resources from Sanity.`);
