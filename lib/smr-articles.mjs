// Public content only; no SMR owner or API credentials are sent to browsers.
export async function smrArticles(fetcher = fetch) {
 const response = await fetcher('https://www.socialmediareminder.com/api/public-articles/gmbf-ventures', {cache:'no-store', signal:AbortSignal.timeout(10000)});
 if (response.status === 404) return []; // Reader not enabled during rollout.
 if (!response.ok) throw new Error('Article service unavailable');
 const data = await response.json();
 if (data.site !== 'gmbf-ventures' || !Array.isArray(data.articles)) throw new Error('Invalid article service response');
 return data.articles;
}
export function smrMetadata(a) {
 return {title:a.seoTitle || a.title,description:a.seoDescription || a.excerpt,alternates:{canonical:a.canonicalUrl},openGraph:{type:'article',title:a.seoTitle || a.title,description:a.seoDescription || a.excerpt,url:a.canonicalUrl,images:(a.images || []).map(i=>({url:i.url,alt:i.alt}))}};
}
