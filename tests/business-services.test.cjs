const {test}=require('node:test'),assert=require('node:assert/strict'),{build}=require('esbuild'),{DatabaseSync}=require('node:sqlite');
test('business cases persist independently, enforce access and reject stale edits',async()=>{
 const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE listings (id INTEGER, title TEXT); INSERT INTO listings VALUES (1,\'Untouched\')');
 globalThis.__serviceTestProfile={id:1,isAdmin:false};
 globalThis.__serviceTestDb={prepare(sql){return{bind(...args){return{async all(){return {results:db.prepare(sql).all(...args)};},async run(){const r=db.prepare(sql).run(...args);return {meta:{changes:Number(r.changes)}};} };},async run(){db.exec(sql);return {};}};}};
 const compiled=await build({entryPoints:['app/api/business-services/route.ts'],bundle:true,platform:'node',format:'cjs',write:false,plugins:[{name:'services-mocks',setup(b){b.onResolve({filter:/^@\/lib\/(auth|runtime-env)$/},args=>({path:args.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},args=>({contents:args.path.endsWith('auth')?`export async function requireProfile(){if(!globalThis.__serviceTestProfile)throw new Response('Unauthorized',{status:401});return globalThis.__serviceTestProfile;}`:`export function getRuntimeEnv(){return {DB:globalThis.__serviceTestDb};}`}));}}]});
 const mod={exports:{}};new Function('module','exports','require',compiled.outputFiles[0].text)(mod,mod.exports,require);const api=mod.exports;
 const request=(method,data)=>new Request('http://local/api/business-services',{method,headers:{'content-type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});
 const data={client:'Example Company',contact:'Email',service:'registration',officer:'Officer A',stage:'Inquiry',due:'2026-10-30',nextAction:'Review documents',notes:'Test',checks:[true]};
 assert.equal((await api.POST(request('POST',{...data,due:'2026-02-31'}))).status,400);
 const created=await api.POST(request('POST',data));assert.equal(created.status,201);const {id}=await created.json();
 const first=await (await api.GET(request('GET'))).json();assert.equal(first.cases.length,1);assert.equal(first.cases[0].checks[0],true);
 globalThis.__serviceTestProfile={id:2,isAdmin:false};assert.equal((await (await api.GET(request('GET'))).json()).cases.length,0);assert.equal((await api.PATCH(request('PATCH',{...data,id,version:1}))).status,409);
 globalThis.__serviceTestProfile={id:1,isAdmin:false};assert.equal((await api.PATCH(request('PATCH',{...data,id,version:1,stage:'Processing'}))).status,200);assert.equal((await api.PATCH(request('PATCH',{...data,id,version:1}))).status,409);
 globalThis.__serviceTestProfile={id:3,isAdmin:true};assert.equal((await (await api.GET(request('GET'))).json()).cases[0].stage,'Processing');
 globalThis.__serviceTestProfile=null;assert.equal((await api.GET(request('GET'))).status,401);assert.equal((await api.GET(new Request('http://local/api/business-services?document=1'))).status,401);
 assert.equal(db.prepare('SELECT title FROM listings').get().title,'Untouched');db.close();delete globalThis.__serviceTestDb;delete globalThis.__serviceTestProfile;
});
