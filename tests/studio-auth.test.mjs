import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import {createHash} from 'node:crypto';
test('Studio requires the marketplace session and serves supplied files unchanged',async()=>{
 const db=new DatabaseSync(':memory:');
 for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));
 db.exec("INSERT INTO profiles(id,name,normalized_name,password_hash,password_salt) VALUES(999,'Studio Test','studio test','',''); INSERT INTO sessions(id,profile_id,expires_at) VALUES('studio-test',999,'2099-01-01');");
 const DB={prepare(sql){let params=[];return {bind(...v){params=v;return this},async raw(){const q=db.prepare(sql);q.setReturnArrays(true);return q.all(...params)},async all(){return {results:db.prepare(sql).all(...params),success:true}}};}};
 const env={DB,BUCKET:{},ASSETS:{fetch:async()=>new Response('Unexpected static asset',{status:500})}};
 const {default:worker}=await import('../dist/server/index.js');
 const request=(path,session='')=>worker.fetch(new Request('https://local'+path,{headers:{cookie:'cbd_profile_session='+session}}),env,{waitUntil(){}});
 for(const path of ['/cbd-studio','/cbd-studio/','/cbd-studio/index.html','/cbd-studio/studio.js?v=202611201523','/cbd-studio/fonts/Montserrat-Regular.ttf']){
  const denied=await request(path);assert.equal(denied.status,302);assert.equal(denied.headers.get('location'),'/');
 }
 const hashes={'index.html':'d2986d01cb4d1ec5fbf386ec71c51cdd8fc87609e49edb40f1a73c879c8d9d3b','studio.js':'3c7cc0ef592c182f854e239d93f1931b215f47ec1ed05bb4ef63fd8f248ce464','studio.css':'b1eba90ba0887449a864e5995accf377ddce3fb2b9530adb0cfd90c5b084a06f','templates.css':'8a7248806d757d83d0201ddf96386929800f82f118992fe1d868fb5f3ea97aa3'};
 for(const [file,hash] of Object.entries(hashes)){
  const expected=readFileSync(new URL('../public/cbd-studio/'+file,import.meta.url));assert.equal(createHash('sha256').update(expected).digest('hex'),hash);
  const res=await request('/cbd-studio/'+file+'?v=202611201523','studio-test');assert.equal(res.status,200);assert.deepEqual(Buffer.from(await res.arrayBuffer()),expected);assert.match(res.headers.get('cache-control'),/private/);
 }
 assert.equal(existsSync(new URL('../dist/client/cbd-studio',import.meta.url)),false);
 db.close();
});








