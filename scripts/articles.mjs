import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
const origin='https://www.gmbfventures.co.uk';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export async function buildArticles({source,output,forbidden,records=null}) {
  records ??= JSON.parse(await readFile(new URL('../content/smr-articles.json',import.meta.url),'utf8'));
  if(!Array.isArray(records)||new Set(records.map(a=>a.slug)).size!==records.length)throw Error('Invalid approved article inventory.');
  if(!records.length)return [];
  const template=await readFile(new URL('insights.html',source),'utf8');
  const pages=[];let cards='',sitemap=await readFile(new URL('sitemap.xml',output),'utf8');
  for(const a of records){
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug)||a.canonical!==origin+'/insights/'+a.slug+'.html'||typeof a.html!=='string'||!/^smr-article:[A-Za-z0-9_-]+:\d+:[a-f0-9]{64}$/.test(a.smrReleaseFingerprint))throw Error('Invalid approved article record.');
    const route='insights/'+a.slug+'.html';
    try{await access(new URL(route,source));throw Error('Article route collides with an existing insight.');}catch(e){if(e.code!=='ENOENT')throw e;}
    const pictures=(a.images||[]).map(image=>{
      const url=new URL(image.url);if(url.protocol!=='https:'||url.username||url.password||!image.alt)throw Error('Invalid approved article image.');
      return '<figure><img src="'+esc(image.url)+'" alt="'+esc(image.alt)+'" loading="lazy" style="max-width:100%;height:auto"></figure>';
    }).join('');
    const body='<main id="main"><section class="section"><article class="wrap article-body" data-smr-release="'+esc(a.smrReleaseFingerprint)+'"><p><a href="/insights.html">← All insights</a></p><p class="eyebrow">'+esc(a.date)+'</p><h1>'+esc(a.title)+'</h1><p class="lead">'+esc(a.excerpt)+'</p>'+pictures+a.html+'</article></section></main>';
    let html=template.replace('<head>','<head>\n<base href="/">').replace(/<title>[\s\S]*?<\/title>/,'<title>'+esc(a.seoTitle||a.title)+' | GMBF Ventures</title>')
      .replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+esc(a.description)+'">')
      .replace(/<link rel="canonical" href="[^"]*">/,'<link rel="canonical" href="'+esc(a.canonical)+'">')
      .replace(/<meta property="og:type" content="[^"]*">/,'<meta property="og:type" content="article">')
      .replace(/<meta property="og:title" content="[^"]*">/,'<meta property="og:title" content="'+esc(a.title)+'">')
      .replace(/<meta property="og:description" content="[^"]*">/,'<meta property="og:description" content="'+esc(a.description)+'">')
      .replace(/<meta property="og:url" content="[^"]*">/,'<meta property="og:url" content="'+esc(a.canonical)+'">')
      .replace(/<main id="main">[\s\S]*?<\/main>/,body);
    if(a.images?.[0])html=html.replace(/<meta property="og:image" content="[^"]*">/,'<meta property="og:image" content="'+esc(a.images[0].url)+'">').replace(/<meta property="og:image:alt" content="[^"]*">/,'<meta property="og:image:alt" content="'+esc(a.images[0].alt)+'">');
    const schema={'@context':'https://schema.org','@type':'Article',headline:a.title,description:a.description,url:a.canonical,datePublished:a.date,dateModified:a.updated,image:(a.images||[]).map(image=>image.url),publisher:{'@type':'Organization',name:'GMBF Ventures'}};
    html=html.replace('</head>','<script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,'\\u003c')+'</script></head>');
    if(forbidden.test(html))throw Error('Review publication restrictions in '+route);
    await mkdir(new URL('insights/',output),{recursive:true});const destination=new URL(route,output);await writeFile(destination,html);pages.push(destination);
    cards+='<a class="pub reveal" href="'+esc(route)+'" data-cat="analysis technical"><span class="tag">Article</span><div><h3>'+esc(a.title)+'</h3><p>'+esc(a.description)+'</p></div><span class="when">'+esc(a.date)+'</span></a>';
    sitemap=sitemap.replace('</urlset>','<url><loc>'+esc(a.canonical)+'</loc><lastmod>'+esc(a.updated)+'</lastmod></url>\n</urlset>');
  }
  const hub=new URL('insights.html',output),html=await readFile(hub,'utf8');
  if(!html.includes('<div id="ins-list">'))throw Error('Insights listing template changed.');
  await writeFile(hub,html.replace('<div id="ins-list">','<div id="ins-list">'+cards));await writeFile(new URL('sitemap.xml',output),sitemap);
  return pages;
}
