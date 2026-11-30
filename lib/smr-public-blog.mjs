import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {smrArticles} from './smr-articles.mjs';
const root=resolve(process.cwd(), "src/site"), origin="https://www.gmbfventures.co.uk";
const esc=v=>String(v || '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function local(path) { try { return await readFile(resolve(root,path),'utf8'); } catch(e) { if(e.code==='ENOENT')return null;throw e; } }
export async function publicBlog(req,res) {
 res.setHeader('Cache-Control','no-store');
 try {
  const slug=String(req.query.smrBlog || 'index');
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return res.status(404).end('Not found');
  if (!['index','sitemap'].includes(slug)) { const saved=await local('insights/'+slug+'.html'); if(saved) {res.setHeader('Content-Type','text/html; charset=utf-8');return res.status(200).send(saved);} }
  const articles=await smrArticles();
  if(slug==='sitemap') {
   let xml=await readFile(resolve(process.cwd(),process.env.VERCEL?'lib/article-static/sitemap.xml':'src/site/sitemap.xml'),'utf8');if(!xml)throw new Error('Missing sitemap');
   xml=xml.replace('</urlset>', articles.filter(a=>!xml.includes('<loc>'+a.canonicalUrl+'</loc>')).map(a=>'<url><loc>'+esc(a.canonicalUrl)+'</loc><lastmod>'+new Date(a.publishedAt).toISOString()+'</lastmod></url>').join('')+'</urlset>');
   res.setHeader('Content-Type','application/xml; charset=utf-8');return res.status(200).send(xml);
  }
  const existing=slug==='index'&&process.env.VERCEL?await readFile(resolve(process.cwd(),'lib/article-static/insights.html'),'utf8'):await local(slug==='index'?'insights.html':'insights/'+slug+'.html');
  res.setHeader('Content-Type','text/html; charset=utf-8');
  if(existing) {
   const cards=articles.filter(a=>!existing.includes('href="'+new URL(a.canonicalUrl).pathname+'"')).map(a=>'<article><h2><a href="'+esc(new URL(a.canonicalUrl).pathname)+'">'+esc(a.title)+'</a></h2><p>'+esc(a.excerpt)+'</p></article>').join('');
   return res.status(200).send(slug==='index'?existing.replace('</main>','<section class="site-shell wrap"><h2>Latest articles</h2>'+cards+'</section></main>'):existing);
  }
  const a=articles.find(a=>a.slug===slug);if(!a)return res.status(404).end('Not found');
  const home=await local('index.html');
  const header=home?.match(/<header[\s\S]*?<\/header>/)?.[0] || '';
  const footer=home?.match(/<footer[\s\S]*?<\/footer>/)?.[0] || '';
  const html='<!doctype html><html lang="en-GB"><head><base href="/"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(a.seoTitle || a.title)+'</title><meta name="description" content="'+esc(a.seoDescription || a.excerpt)+'"><link rel="canonical" href="'+esc(a.canonicalUrl)+'"><meta property="og:type" content="article"><meta property="og:title" content="'+esc(a.title)+'"><meta property="og:description" content="'+esc(a.seoDescription || a.excerpt)+'"><meta property="og:url" content="'+esc(a.canonicalUrl)+'">'+(a.images[0]?'<meta property="og:image" content="'+esc(a.images[0].url)+'">':'')+'<link rel="stylesheet" href="/assets/css/site.css"><link rel="stylesheet" href="/assets/css/site.css"></head><body>'+header+'<main id="main" class="site-shell wrap"><article class="article-copy prose"><a href="/insights.html">All articles</a><h1>'+esc(a.title)+'</h1><p>'+esc(a.excerpt)+'</p>'+a.images.map(i=>'<img style="max-width:100%;height:auto" src="'+esc(i.url)+'" alt="'+esc(i.alt)+'">').join('')+a.html+'</article></main>'+footer+'</body></html>';
  return res.status(200).send(html);
 } catch {return res.status(503).end('Articles are temporarily unavailable. Please try again.');}
}
