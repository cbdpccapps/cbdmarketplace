import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
test('requirement range and custom projects persist, enforce ownership and preserve legacy records',async()=>{
 const db=new DatabaseSync(':memory:');const migrations=readdirSync(new URL('../drizzle/',import.meta.url)).filter(n=>n.endsWith('.sql')).sort();
 for(const n of migrations.slice(0,-1))db.exec(readFileSync(new URL('../drizzle/'+n,import.meta.url),'utf8'));
 db.exec("INSERT INTO profiles(id,name,normalized_name,password_hash,password_salt) VALUES(1,'Owner','owner','',''),(2,'Other','other','',''); INSERT INTO sessions(id,profile_id,expires_at) VALUES('owner',1,'2099-01-01'),('other',2,'2099-01-01'); INSERT INTO requirements(id,owner_id,owner_name,client,need,location,budget_label,move_in,raw_text,bedrooms) VALUES(900001,1,'Owner','Client','2BR–3BR','BGC','180000','October','Unit requirement: 2BR–3BR',2)");
 db.exec(readFileSync(new URL('../drizzle/'+migrations.at(-1),import.meta.url),'utf8'));
 assert.equal(db.prepare('select bedrooms from requirements where id=900001').get().bedrooms,2);
 const DB={prepare(sql){let params=[];return{bind(...p){params=p;return this;},async raw(){const s=db.prepare(sql);s.setReturnArrays(true);return s.all(...params);},async all(){return{results:db.prepare(sql).all(...params),success:true};},async run(){return{success:true,meta:{changes:Number(db.prepare(sql).run(...params).changes)}};}}}};
 const {default:worker}=await import('../dist/server/index.js');
 const request=(session,method,body)=>worker.fetch(new Request('http://localhost/api/requirements',{method,headers:{'content-type':'application/json',cookie:`cbd_profile_session=${session}`},...(body?{body:JSON.stringify(body)}:{})}),{DB,BUCKET:{},ASSETS:{fetch:async()=>new Response('',{status:404})}},{waitUntil(){},passThroughOnException(){}});
 let response=await request('owner','GET');assert.equal(response.status,200);let data=await response.json();assert.equal(data.requirements.find(r=>r.id===900001).bedroomsMax,3);
 const changes={client:'Client',need:'2–3 BR',transaction:'For Lease',category:'Residential Condominium',type:'Condominium Unit',location:'BGC',bedrooms:2,bedroomsMax:3,unitRequirement:'2–3 BR',rawText:'Original 2BR–3BR',preferredProjects:['The Seasons','Custom Project']};
 response=await request('other','PATCH',{id:900001,action:'edit',changes});assert.equal(response.status,403);
 response=await request('owner','PATCH',{id:900001,action:'edit',changes});assert.equal(response.status,200,await response.clone().text());
 data=await (await request('owner','GET')).json();assert.equal(data.requirements.find(r=>r.id===900001).bedroomsMax,3);assert.deepEqual(data.requirements.find(r=>r.id===900001).preferredProjects,changes.preferredProjects);
 response=await request('owner','PATCH',{id:900001,action:'edit',changes:{...changes,bedroomsMax:1}});assert.equal(response.status,400);
 response=await request('owner','PATCH',{id:900001,action:'edit',changes:{...changes,bedrooms:null,bedroomsMax:null,unitRequirement:'Any bedrooms',preferredProjects:[]}});assert.equal(response.status,200);
 data=await (await request('owner','GET')).json();assert.equal(data.requirements.find(r=>r.id===900001).bedrooms,null);assert.deepEqual(data.requirements.find(r=>r.id===900001).preferredProjects,[]);
 response=await request('owner','POST',changes);assert.equal(response.status,201,await response.clone().text());data=await response.json();assert.equal(data.requirement.bedroomsMax,3);assert.deepEqual(data.requirement.preferredProjects,changes.preferredProjects);db.close();
});


