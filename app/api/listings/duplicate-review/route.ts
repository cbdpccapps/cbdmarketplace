import {and,eq,inArray,or} from 'drizzle-orm';
import {getDb} from '@/db';
import {duplicateDismissals,listings} from '@/db/schema';
import {requireProfile} from '@/lib/auth';
export async function GET(request:Request){try{
 const profile=await requireProfile(request);
 const rows=await getDb().select().from(duplicateDismissals).where(eq(duplicateDismissals.profileId,profile.id));
 return Response.json({pairs:rows.map(row=>`${row.firstId}:${row.secondId}`)},{headers:{'Cache-Control':'no-store'}});
}catch(error){return error instanceof Response?error:Response.json({error:'Unable to load duplicate decisions.'},{status:500});}}
export async function POST(request:Request){try{
 const profile=await requireProfile(request),body=await request.json();
 const ids=[body.firstId,body.secondId];
 if(ids.some(id=>!Number.isSafeInteger(id)||id<=0)||ids[0]===ids[1]||typeof body.dismissed!=='boolean')return Response.json({error:'Choose two different published listings.'},{status:400});
 ids.sort((a,b)=>a-b);const [firstId,secondId]=ids,db=getDb();
 const visible=await db.select({id:listings.id}).from(listings).where(and(inArray(listings.id,ids),profile.isAdmin ? undefined : or(eq(listings.isLocked,false),eq(listings.ownerId,profile.id))));
 if(visible.length!==2)return Response.json({error:'One or both listings are unavailable.'},{status:403});
 if(body.dismissed)await db.insert(duplicateDismissals).values({profileId:profile.id,firstId,secondId}).onConflictDoNothing();
 else await db.delete(duplicateDismissals).where(and(eq(duplicateDismissals.profileId,profile.id),eq(duplicateDismissals.firstId,firstId),eq(duplicateDismissals.secondId,secondId)));
 return Response.json({key:`${firstId}:${secondId}`,dismissed:body.dismissed});
}catch(error){return error instanceof Response?error:Response.json({error:'Unable to save duplicate decision. Please retry.'},{status:500});}}
