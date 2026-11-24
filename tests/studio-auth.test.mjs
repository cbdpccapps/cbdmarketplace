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
 for(const path of ['/cbd-studio','/cbd-studio/','/cbd-studio/index.html','/cbd-studio/studio.js?v=202611241430','/cbd-studio/fonts/Montserrat-Regular.ttf','/cbd-studio/vendor/pdfjs/pdf.min.js','/cbd-studio/vendor/pdfjs/pdf.worker.min.js','/cbd-studio/vendor/ocr/worker.min.js','/cbd-studio/vendor/ocr/eng.traineddata']){
  const denied=await request(path);assert.equal(denied.status,302);assert.equal(denied.headers.get('location'),'/');
 }
 const hashes={'index.html':'603dba4f7c704cb51cae8b3d3c184be42bff6f05acb8baca64474ac7db9d542c','studio.js':'4ba6702fb4ec88bbd35a171f84632d851135d94169098f9102ae478bf4472abc','studio.css':'03571cd31b0390268e48bbedd850dea0fe7bc83ead11847e52b755d1a2e96a15','templates.css':'b76173918a6d2ba3ebb524e5f2a357873730ab7b32e7f5f854dd81c415bf05fe','vendor/pdfjs/pdf.min.js':'5b5799e6f8c680663207ac5b42ee14eed2a406fa7af48f50c154f0c0b1566946','vendor/pdfjs/pdf.worker.min.js':'feabdf309770ed24bba31a5467836cdc8cf639c705af27d52b585b041bb8527b','vendor/ocr/tesseract.min.js':'10fff78484067759c43028a02a72d76d0b90eb17302bb23b58a9ec5410bc928b','vendor/ocr/worker.min.js':'38645599043239c0eb6db08a6504a92dcdc292200535f3e9339cd77c4443b842','vendor/ocr/tesseract-core-lstm.wasm.js':'775a35df6f2ae100e02609443e6bd5cafcd07983dd6175454ca4a432a7730687','vendor/ocr/eng.traineddata':'7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2','vendor/ocr/chi_sim.traineddata':'a5fcb6f0db1e1d6d8522f39db4e848f05984669172e584e8d76b6b3141e1f730','vendor/ocr/chi_tra.traineddata':'529c5b5797d64b126065cd55f2bb4c7fd7b15790798091b1ff259941a829330b'};
 for(const [file,hash] of Object.entries(hashes)){
  const expected=readFileSync(new URL('../public/cbd-studio/'+file,import.meta.url));assert.equal(createHash('sha256').update(expected).digest('hex'),hash);
  const res=await request('/cbd-studio/'+file+'?v=202611241430','studio-test');assert.equal(res.status,200);assert.deepEqual(Buffer.from(await res.arrayBuffer()),expected);assert.match(res.headers.get('cache-control'),/private/);
 }
 assert.equal(existsSync(new URL('../dist/client/cbd-studio',import.meta.url)),false);
 db.close();
});











