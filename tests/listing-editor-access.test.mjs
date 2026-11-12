import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';

test('website editor can edit other listings with explicit admin visibility and preserved ownership', async()=>{
 const db=new DatabaseSync(':memory:');
 for(const name of readdirSync(new URL('../drizzle/',import.meta.url)).filter(n=>n.endsWith('.sql')).sort())db.exec(readFileSync(new URL('../drizzle/'+name,import.meta.url),'utf8'));
 db.exec(`INSERT INTO profiles(id,name,normalized_name,password_hash,password_salt) VALUES(1,'Uploader','uploader','',''),(16,'Claude','claude','',''),(17,'Ordinary','ordinary','','');
 INSERT INTO sessions(id,profile_id,expires_at) VALUES('owner',1,'2099-01-01'),('editor',16,'2099-01-01'),('ordinary',17,'2099-01-01');
 INSERT INTO listings(id,owner_id,owner_name,title,location,is_locked,owner_contact,owner_contact_private) VALUES(900001,1,'Uploader','Private listing','BGC',1,'PRIVATE CONTACT',1),(900002,16,'Claude','Claude upload','Makati',0,'',1);`);
 const DB={prepare(sql){
   let params=[];
   return {
     bind(...v){params=v;return this},
     async raw(){const q=db.prepare(sql);q.setReturnArrays(true);return q.all(...params)},
     async all(){return {results:db.prepare(sql).all(...params),success:true}},
     async run(){return {success:true,meta:{changes:Number(db.prepare(sql).run(...params).changes)}}}
   };
 }};
 const env={DB,BUCKET:{},ASSETS:{fetch:async()=>new Response('',{status:404})},LISTING_EDITOR_PROFILE_IDS:'16',ADMIN_PROFILE_IDS:'16',BACKUP_PASSPHRASE:'test-only-backup-passphrase',LISTING_UPLOADER_LABELS:JSON.stringify({'16':'Jasper Olaybar'})};
 const {default:worker}=await import('../dist/server/index.js');
 const request=(session,path,method='GET',body)=>worker.fetch(new Request('https://local'+path,{method,headers:{cookie:'cbd_profile_session='+session,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),env,{waitUntil(){},passThroughOnException(){}});
 assert.equal((await request('ordinary','/api/listings','PATCH',{id:900001,action:'address',changes:{location:'Denied'}})).status,403);
 const results=await(await request('editor','/api/listings')).json();
 const other=results.listings.find(p=>p.id===900001),own=results.listings.find(p=>p.id===900002);
 assert.equal(other.canEdit,true);assert.equal(other.ownerContact,"PRIVATE CONTACT");
 assert.equal(own.owner,'Claude');assert.equal(own.uploadedBy,'Jasper Olaybar');
 assert.equal((await request('editor','/api/listings','PATCH',{id:900001,action:'address',changes:{location:'Updated address'}})).status,200);
 assert.equal((await request('editor','/api/listings','PATCH',{id:900001,action:'project-name',changes:{projectName:'Updated project'}})).status,200);
 assert.equal((await request('editor','/api/listings','PATCH',{id:900001,action:'edit',changes:{title:'Updated listing',transaction:'For Lease',category:'Office Space',ownerContact:'REPLACE',ownerContactPrivate:false}})).status,200);
 const row=db.prepare('SELECT owner_id,owner_name,owner_contact,owner_contact_private,is_locked,title FROM listings WHERE id=900001').get();
 assert.equal(row.title,'Updated listing');assert.equal(row.owner_id,1);assert.equal(row.owner_name,'Uploader');assert.equal(row.is_locked,1);assert.equal(row.owner_contact,'REPLACE');assert.equal(row.owner_contact_private,0);
 assert.equal((await request('editor','/api/listings','DELETE',{id:900001})).status,403);
 assert.equal((await request('editor','/api/listings/privacy','POST',{id:900001,locked:false})).status,403);
 assert.equal((await request('editor','/api/photos?listingId=900001')).status,200);
 assert.equal((await request('ordinary','/api/photos?listingId=900001')).status,403);
 assert.equal((await request('editor','/api/photos?viewListingId=900001')).status,200);
 assert.equal((await request('ordinary','/api/photos?viewListingId=900001')).status,403);
 const me=await(await request('editor','/api/auth/me')).json();assert.equal(me.profile.isAdmin,true);assert.equal(me.profile.canEditAllListings,true);
 const deniedBackup=await request('ordinary','/api/backup/export','POST',{password:'wrong'});assert.equal(deniedBackup.status,403);
 const protectedBackup=await request('editor','/api/backup/export','POST',{password:'wrong'});assert.equal(protectedBackup.status,401);assert.match(await protectedBackup.text(),/passphrase/i);
 const backup=await request('editor','/api/backup/export','POST',{password:env.BACKUP_PASSPHRASE});assert.equal(backup.status,200);await backup.arrayBuffer();
 env.LISTING_EDITOR_PROFILE_IDS='';env.ADMIN_PROFILE_IDS='';
 assert.equal((await request('editor','/api/listings','PATCH',{id:900001,action:'address',changes:{location:'Denied'}})).status,403);
 db.close();
});
