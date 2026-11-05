import {and,eq} from 'drizzle-orm';
import {getDb} from '@/db';
import {listings,listingPhotos} from '@/db/schema';
import {requireProfile} from '@/lib/auth';
import {mergeManagers} from '@/lib/possible-duplicates';
const fields=['title','projectName','location','price','priceLabel','area','beds','baths','parking','furnishing','availability','floorLevel','description'] as const;
export async function POST(request:Request){try{
 const profile=await requireProfile(request),body=await request.json(),id=Number(body.targetId),sourceId=Number(body.sourceId)||0,db=getDb();
 if(!Number.isInteger(id)||id<=0||sourceId===id)return Response.json({error:'Choose two different listings.'},{status:400});
 const [target]=await db.select().from(listings).where(and(eq(listings.id,id),eq(listings.ownerId,profile.id)));
 if(!target)return Response.json({error:'Only the uploader can merge into this listing.'},{status:403});
 const [source]=sourceId?await db.select().from(listings).where(and(eq(listings.id,sourceId),eq(listings.ownerId,profile.id))):[];
 if(sourceId&&!source)return Response.json({error:'You must own both listings to merge them.'},{status:403});
 if(body.additionalManagers!==undefined&&(typeof body.additionalManagers!=='string'||body.additionalManagers.length>2000))return Response.json({error:'Invalid additional manager names.'},{status:400});
 const incoming:Record<string,any>=source||body.draft||{},updates:Record<string,unknown>={listingManager:mergeManagers(target.listingManager?.trim()||target.ownerName,source?(source.listingManager?.trim()||source.ownerName):incoming.manager,body.additionalManagers)};
 if(String(updates.listingManager).length>2000)return Response.json({error:'Manager names are too long.'},{status:400});
 for(const key of fields)if(Array.isArray(body.fields)&&body.fields.includes(key)&&incoming[key]!=null){const value=incoming[key];if(['price','area','beds','baths','parking'].includes(key)){const parsed=typeof value==='number'?value:Number(String(value).replace(/,/g,'').match(/^-?\d+(?:\.\d+)?/)?.[0]);if(!Number.isFinite(parsed)||parsed<0)return Response.json({error:'Invalid numeric detail.'},{status:400});updates[key]=parsed;}else updates[key]=String(value).slice(0,key==='description'?20000:500);}
 if(body.appendRaw&&incoming.rawText)updates.rawText=[target.rawText,String(incoming.rawText).slice(0,50000)].filter(Boolean).join('\n\nAdditional supplied details:\n');
 if(source){for(const key of ['ownerContact','commissionInfo','internalNotes','privateNotes'] as const)if(source[key]&&source[key]!==target[key])updates[key]=[target[key],source[key]].filter(Boolean).join('\n');updates.ownerContactPrivate=target.ownerContactPrivate||source.ownerContactPrivate;updates.commissionInfoPrivate=target.commissionInfoPrivate||source.commissionInfoPrivate;updates.internalNotesPrivate=target.internalNotesPrivate||source.internalNotesPrivate;updates.isManagement=target.isManagement||source.isManagement;
 await db.batch([db.update(listings).set(updates).where(eq(listings.id,id)),db.update(listingPhotos).set({listingId:id,isCover:false}).where(eq(listingPhotos.listingId,sourceId)),db.delete(listings).where(eq(listings.id,sourceId))]);
 }else await db.update(listings).set(updates).where(eq(listings.id,id));
 return Response.json({merged:true,id});
 }catch(error){if(error instanceof Response)return error;return Response.json({error:'Merge failed. Please refresh and retry.'},{status:500});}}
