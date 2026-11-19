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
 for(const path of ['/cbd-studio','/cbd-studio/','/cbd-studio/index.html','/cbd-studio/studio.js?v=202611191048','/cbd-studio/fonts/Montserrat-Regular.ttf']){
  const denied=await request(path);assert.equal(denied.status,302);assert.equal(denied.headers.get('location'),'/');
 }
 const hashes={'index.html':'a68ef400d656982c39317f16ce1cac9de6deb29318280dea511a76eb3bb22aab','studio.js':'c4c1ae7c4c3c4a10f20f65efde7949e865fbf9faf0a6fe8c2832faf66cdedd1e','studio.css':'551903142fb7123995ec54523eb23de422aeb81ad406ab83234192f210742dbd','templates.css':'cbf8c81646d19b352ed86bd33fc4bbecc80afa104f205f73a3581add111781a8'};
 for(const [file,hash] of Object.entries(hashes)){
  const expected=readFileSync(new URL('../public/cbd-studio/'+file,import.meta.url));assert.equal(createHash('sha256').update(expected).digest('hex'),hash);
  const res=await request('/cbd-studio/'+file+'?v=202611191048','studio-test');assert.equal(res.status,200);assert.deepEqual(Buffer.from(await res.arrayBuffer()),expected);assert.match(res.headers.get('cache-control'),/private/);
 }
 assert.equal(existsSync(new URL('../dist/client/cbd-studio',import.meta.url)),false);
 db.close();
});



