const {test}=require('node:test'),assert=require('node:assert/strict'),{build}=require('esbuild'),{DatabaseSync}=require('node:sqlite');
test('not-duplicate decisions persist per profile, are symmetric, reversible and respect visibility',async()=>{
 const compiled=await build({stdin:{contents:`export {GET,POST} from './app/api/listings/duplicate-review/route';export {listings,duplicateDismissals} from './db/schema';export {getTableConfig} from 'drizzle-orm/sqlite-core';export {drizzle} from 'drizzle-orm/d1';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false,plugins:[{name:'mocks',setup(b){b.onResolve({filter:/^@\/(db|lib\/auth)$/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:a.path==='@/db'?`export function getDb(){return globalThis.reviewDb}`:`export async function requireProfile(){return {id:globalThis.reviewProfile}}`}));}}]});
 const m={exports:{}};new Function('module','exports','require',compiled.outputFiles[0].text)(m,m.exports,require);const api=m.exports,db=new DatabaseSync(':memory:');
 for(const table of [api.listings,api.duplicateDismissals]){const c=api.getTableConfig(table);db.exec(`CREATE TABLE ${c.name} (${c.columns.map(x=>`"${x.name}" ${x.getSQLType()}${x.name==='id'?' PRIMARY KEY':''}`).join(',')})`);}
 db.exec('CREATE UNIQUE INDEX pair_idx ON duplicate_dismissals(profile_id,first_id,second_id)');
 const stmt=(sql,args=[])=>({bind(...v){return stmt(sql,v)},async raw(){const q=db.prepare(sql);q.setReturnArrays(true);return q.all(...args)},async all(){return{results:db.prepare(sql).all(...args)}},async run(){db.prepare(sql).run(...args);return{results:[],success:true}}});
 globalThis.reviewDb=api.drizzle({prepare:sql=>stmt(sql)});globalThis.reviewProfile=1;
 db.exec("INSERT INTO listings(id,owner_id,is_locked) VALUES(1,1,0),(2,2,0),(3,2,1)");
 const call=body=>api.POST(new Request('http://local/api/listings/duplicate-review',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));
 assert.equal((await call({firstId:1,secondId:1,dismissed:true})).status,400);
 assert.equal((await call({firstId:1,secondId:3,dismissed:true})).status,403);
 assert.equal((await call({firstId:2,secondId:1,dismissed:true})).status,200);
 assert.equal((await call({firstId:1,secondId:2,dismissed:true})).status,200);
 const get=async()=>(await (await api.GET(new Request('http://local'))).json()).pairs;
 assert.deepEqual(await get(),['1:2']);
 globalThis.reviewProfile=2;assert.deepEqual(await get(),[]);
 await call({firstId:1,secondId:2,dismissed:false});globalThis.reviewProfile=1;assert.deepEqual(await get(),['1:2']);
 await call({firstId:2,secondId:1,dismissed:false});assert.deepEqual(await get(),[]);
 db.close();delete globalThis.reviewDb;delete globalThis.reviewProfile;
});
