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
 for(const path of ['/cbd-studio','/cbd-studio/','/cbd-studio/index.html','/cbd-studio/studio.js?v=202611230840','/cbd-studio/fonts/Montserrat-Regular.ttf','/cbd-studio/vendor/pdfjs/pdf.min.js','/cbd-studio/vendor/pdfjs/pdf.worker.min.js']){
  const denied=await request(path);assert.equal(denied.status,302);assert.equal(denied.headers.get('location'),'/');
 }
 const hashes={'index.html':'b2653cba065dc2604fec338694bdc9c8da37df963c8f458139d162379b6062be','studio.js':'04b4ecd1a856116fc3bec06868e9ac2c31c0100c1785a3cc4aaed2bba0b6da6c','studio.css':'f46b3a7d00f955391f47f2abb5c0702f3c6f9a53a59a81aed48fd07c59403616','templates.css':'9a771f375ad3e9bd1617b2445ea589b831acb6d67dc8100c160e9b20176dee0c','vendor/pdfjs/pdf.min.js':'5b5799e6f8c680663207ac5b42ee14eed2a406fa7af48f50c154f0c0b1566946','vendor/pdfjs/pdf.worker.min.js':'feabdf309770ed24bba31a5467836cdc8cf639c705af27d52b585b041bb8527b'};
 for(const [file,hash] of Object.entries(hashes)){
  const expected=readFileSync(new URL('../public/cbd-studio/'+file,import.meta.url));assert.equal(createHash('sha256').update(expected).digest('hex'),hash);
  const res=await request('/cbd-studio/'+file+'?v=202611230840','studio-test');assert.equal(res.status,200);assert.deepEqual(Buffer.from(await res.arrayBuffer()),expected);assert.match(res.headers.get('cache-control'),/private/);
 }
 assert.equal(existsSync(new URL('../dist/client/cbd-studio',import.meta.url)),false);
 db.close();
});










