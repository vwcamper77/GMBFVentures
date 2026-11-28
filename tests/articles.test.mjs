import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildArticles} from '../scripts/articles.mjs';

async function fixture(run){
 const root=await mkdtemp(join(tmpdir(),'gmbf-articles-')),source=pathToFileURL(root+'/source/'),output=pathToFileURL(root+'/output/');
 await mkdir(source);await mkdir(output);
 const template='<html><head><title>Insights</title><meta name="description" content="Existing"><link rel="canonical" href="https://www.gmbfventures.co.uk/insights.html"><meta property="og:type" content="website"><meta property="og:title" content="Insights"><meta property="og:description" content="Existing"><meta property="og:url" content="https://www.gmbfventures.co.uk/insights.html"></head><body><main id="main"><div id="ins-list"></div></main></body></html>';
 await writeFile(new URL('insights.html',source),template);await writeFile(new URL('insights.html',output),template);await writeFile(new URL('sitemap.xml',output),'<urlset></urlset>');
 try{await run({source,output,forbidden:/First Rail/});}finally{await rm(root,{recursive:true,force:true});}
}
const record={slug:'private-check',title:'Private review & validation',seoTitle:'A reviewed article',description:'A private technical article verification with a useful description.',excerpt:'Private check.',date:'2026-11-28',updated:'2026-11-28',canonical:'https://www.gmbfventures.co.uk/insights/private-check.html',html:'<h2>Review</h2><p>Owner-approved body.</p>',images:[{url:'https://www.socialmediareminder.com/image.jpg',alt:'Approved <cover>'}],smrReleaseFingerprint:'smr-article:fixture:1:'+'a'.repeat(64)};
test('approved article renders its fingerprint, escaped metadata, cover, listing and canonical sitemap entry',()=>fixture(async options=>{
 const pages=await buildArticles({...options,records:[record]});assert.equal(pages.length,1);
 const html=await readFile(pages[0],'utf8');assert.ok(html.includes(record.smrReleaseFingerprint));assert.ok(html.includes(record.html));assert.ok(html.includes('Private review &amp; validation'));assert.ok(html.includes('alt="Approved &lt;cover&gt;"'));assert.ok(html.includes('<base href="/">'));
 assert.ok((await readFile(new URL('sitemap.xml',options.output),'utf8')).includes(record.canonical));
 assert.ok((await readFile(new URL('insights.html',options.output),'utf8')).includes('insights/private-check.html'));
 assert.equal((await readFile(new URL('insights.html',options.source),'utf8')).includes(record.slug),false);
}));
test('unverified records, duplicate routes, preserved insights and publication restrictions fail closed',()=>fixture(async options=>{
 for(const records of [[{...record,canonical:'https://wrong.example.com'}],[{...record,smrReleaseFingerprint:''}],[record,record],[{...record,html:'<p>First Rail</p>'}]])await assert.rejects(buildArticles({...options,records}));
 await mkdir(new URL('insights/',options.source));await writeFile(new URL('insights/private-check.html',options.source),'Original');
 await assert.rejects(buildArticles({...options,records:[record]}),/collides/);
}));
