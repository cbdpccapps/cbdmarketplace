import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';

test('admin code combines ownership, preserves locks and keeps ordinary users out', async()=>{
 const db=new DatabaseSync(':memory:');
 for(const name of readdirSync(new URL('../drizzle/',import.meta.url)).filter(n=>n.endsWith('.sql')).sort())db.exec(readFileSync(new URL('../drizzle/'+name,import.meta.url),'utf8'));
 db.exec(`INSERT INTO profiles(id,name,normalized_name,password_hash,password_salt,is_admin) VALUES(1,'Jasper Olaybar','jasper olaybar','','',1),(16,'Claude','claude','','',0),(17,'Ordinary','ordinary','','',0);
 INSERT INTO sessions(id,profile_id,expires_at) VALUES('jasper',1,'2099-01-01'),('claude',16,'2099-01-01'),('ordinary',17,'2099-01-01');
 INSERT INTO listings(id,owner_id,owner_name,title,location,is_locked) VALUES(900001,17,'Ordinary','Other private listing','BGC',1),(900002,16,'Claude','Claude private upload','Makati',1),(900003,1,'Jasper Olaybar','Jasper private upload','BGC',1);`);
 const DB={prepare(sql){let params=[];return {bind(...v){params=v;return this},async raw(){const q=db.prepare(sql);q.setReturnArrays(true);return q.all(...params)},async first(){return db.prepare(sql).get(...params)||null},async all(){return {results:db.prepare(sql).all(...params),success:true}},async run(){return {success:true,meta:{changes:Number(db.prepare(sql).run(...params).changes)}}}}},async batch(items){db.exec('BEGIN');try {const results=[];for(const item of items)results.push(await item.run());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const env={DB,BUCKET:{},ASSETS:{fetch:async()=>new Response('',{status:404})},ADMIN_ACCESS_CODE:'test-code',COMBINED_PROFILE_NAME:'Jasper Olaybar',COMBINED_PROFILE_ALIAS:'Claude'};
 const {default:worker}=await import('../dist/server/index.js');
 const request=(session,path,method='GET',body)=>worker.fetch(new Request('https://local'+path,{method,headers:{cookie:'cbd_profile_session='+session,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),env,{waitUntil(){},passThroughOnException(){}});
 assert.equal((await request('','/api/auth/admin','POST',{code:'wrong-code'})).status,401);
 assert.equal(db.prepare('SELECT owner_id FROM listings WHERE id=900002').get().owner_id,16);
 const admin=await request('','/api/auth/admin','POST',{code:'test-code'});assert.equal(admin.status,200);const profile=(await admin.json()).profile;assert.equal(profile.id,1);assert.equal(profile.isAdmin,true);assert.match(admin.headers.get('set-cookie'),/HttpOnly/);
 assert.deepEqual({...db.prepare('SELECT owner_id,owner_name,is_locked FROM listings WHERE id=900002').get()},{owner_id:1,owner_name:'Jasper Olaybar',is_locked:1});
 assert.equal(db.prepare("SELECT profile_id FROM sessions WHERE id='claude'").get().profile_id,1);
 assert.equal((await request('','/api/auth/admin','POST',{code:'test-code'})).status,200);
 const own=await(await request('ordinary','/api/listings')).json();assert.deepEqual(own.listings.filter(p=>p.id>=900000).map(p=>p.id),[900001]);
 const all=await(await request('claude','/api/listings')).json();assert.equal(all.listings.filter(p=>p.id>=900000).length,3);
 assert.equal((await request('ordinary','/api/photos?listingId=900002')).status,403);
 assert.equal((await request('claude','/api/photos?listingId=900001')).status,200);
 const me=await(await request('claude','/api/auth/me')).json();assert.equal(me.profile.name,'Jasper Olaybar');assert.equal(me.profile.isAdmin,true);
 db.close();
});
