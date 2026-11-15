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
 for(const path of ['/cbd-studio','/cbd-studio/','/cbd-studio/index.html','/cbd-studio/studio.js?v=202611152202','/cbd-studio/fonts/Montserrat-Regular.ttf']){
  const denied=await request(path);assert.equal(denied.status,302);assert.equal(denied.headers.get('location'),'/');
 }
 const hashes={'index.html':'3907b41de4d220b6a7821dcc7a5fb305b14b2fd9b8eac89e58879e5c1b032056','studio.js':'6ecd2ce9a7105db7dd7e6082a1de47e5564ce8d8b94b853dd532c3bc771cec17','studio.css':'3db38ec5f0fc55088c64a00e06af52910f8d70d0da086566e0e5eae75e522c5f','templates.css':'cbf8c81646d19b352ed86bd33fc4bbecc80afa104f205f73a3581add111781a8'};
 for(const [file,hash] of Object.entries(hashes)){
  const expected=readFileSync(new URL('../public/cbd-studio/'+file,import.meta.url));assert.equal(createHash('sha256').update(expected).digest('hex'),hash);
  const res=await request('/cbd-studio/'+file+'?v=202611152202','studio-test');assert.equal(res.status,200);assert.deepEqual(Buffer.from(await res.arrayBuffer()),expected);assert.match(res.headers.get('cache-control'),/private/);
 }
 assert.equal(existsSync(new URL('../dist/client/cbd-studio',import.meta.url)),false);
 db.close();
});

