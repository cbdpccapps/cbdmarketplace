import {requireProfile} from '@/lib/auth';
import {getRuntimeEnv} from '@/lib/runtime-env';
import {validateServiceCase} from '@/lib/business-services';
// This department has its own table. It never queries or mutates listings.
export const CASE_SCHEMA=`CREATE TABLE IF NOT EXISTS business_service_cases (id TEXT PRIMARY KEY, owner_id INTEGER NOT NULL, data TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`;
async function database(){const db=getRuntimeEnv().DB;await db.prepare(CASE_SCHEMA).run();return db;}
function failure(e:unknown){if(e instanceof Response)return e;return Response.json({error:'Unable to save or load business service records. Please retry.'},{status:500});}
export async function GET(request:Request){try{
 const profile=await requireProfile(request);
 if(new URL(request.url).searchParams.has('document')){const {workflowDocument}=await import('@/lib/business-workflow-document');const bytes=Uint8Array.from(atob(workflowDocument),c=>c.charCodeAt(0));return new Response(bytes,{headers:{'content-type':'application/pdf','content-disposition':'inline; filename="CBD-Service-Workflows.pdf"','cache-control':'private, no-store'}});}
 const db=await database();const {results}=await db.prepare('SELECT id,data,version,created_at,updated_at FROM business_service_cases WHERE (? = 1 OR owner_id = ?) ORDER BY updated_at DESC').bind(profile.isAdmin?1:0,profile.id).all<{id:string;data:string;version:number;created_at:string;updated_at:string}>();
 return Response.json({cases:results.map((r:{id:string;data:string;version:number;created_at:string;updated_at:string})=>({...JSON.parse(r.data),id:r.id,version:r.version,createdAt:r.created_at,updatedAt:r.updated_at}))},{headers:{'cache-control':'private, no-store'}});
 }catch(e){return failure(e);}}
export async function POST(request:Request){try{
 const profile=await requireProfile(request);let data;try{data=validateServiceCase(await request.json());}catch(e){return Response.json({error:e instanceof Error?e.message:'Invalid case.'},{status:400});}
 const db=await database(),id=crypto.randomUUID();await db.prepare('INSERT INTO business_service_cases (id,owner_id,data) VALUES (?,?,?)').bind(id,profile.id,JSON.stringify(data)).run();return Response.json({id},{status:201});
 }catch(e){return failure(e);}}
export async function PATCH(request:Request){try{
 const profile=await requireProfile(request);let data,input;try{input=await request.json();data=validateServiceCase(input);if(typeof input.id!=='string'||!Number.isInteger(input.version))throw Error('Invalid record.');}catch(e){return Response.json({error:e instanceof Error?e.message:'Invalid case.'},{status:400});}
 const db=await database();const result=await db.prepare('UPDATE business_service_cases SET data=?,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND version=? AND (? = 1 OR owner_id=?)').bind(JSON.stringify(data),input.id,input.version,profile.isAdmin?1:0,profile.id).run();
 if(!result.meta.changes)return Response.json({error:'This case changed or is unavailable. Refresh the workspace before editing again.'},{status:409});return Response.json({ok:true});
 }catch(e){return failure(e);}}

