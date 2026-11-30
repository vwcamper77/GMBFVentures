import assert from 'node:assert/strict';
const site='gmbf-ventures';
const origin='https://www.gmbfventures.co.uk';
const canonicalUrl=origin+'/insights/direct-test.html';
global.fetch=async()=>Response.json({site,articles:[{id:'test',slug:'direct-test',title:'A <safe> title',excerpt:'Summary',html:'<h2>Approved content</h2><p>Text</p>',canonicalUrl,images:[],publishedAt:1000}]});
const {publicBlog}=await import(process.cwd()+'/lib/smr-public-blog.mjs');
async function request(slug){const r={headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},send(body){this.body=body;return this;},end(body){this.body=body;return this;}};await publicBlog({query:{smrBlog:slug}},r);return r;}
let r=await request('direct-test');assert.equal(r.code,200);assert.ok(r.body.includes(canonicalUrl));assert.ok(r.body.includes('A &lt;safe&gt; title'));assert.ok(r.body.includes('<h2>Approved content</h2>'));
r=await request('index');assert.equal(r.code,200);assert.ok(r.body.includes('direct-test'));
r=await request('sitemap');assert.equal(r.code,200);assert.ok(r.body.includes(canonicalUrl));
assert.equal((await request('../secret')).code,404);
global.fetch=async()=>{throw new Error('offline');};assert.equal((await request('direct-test')).code,503);
console.log(site+': article, index, sitemap, escaping, path rejection and outage passed');
