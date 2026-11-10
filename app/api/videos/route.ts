import {and,asc,eq,like} from "drizzle-orm";
import {getDb} from "@/db";
import {listingPhotos,listings} from "@/db/schema";
import {getSessionProfile,requireProfile} from "@/lib/auth";
import {getRuntimeEnv} from "@/lib/runtime-env";
import {MAX_VIDEO_BYTES,VIDEO_TYPES,videoRange,validVideoHeader} from "@/lib/listing-video";
const isVideo=like(listingPhotos.mimeType,"video/%");
export async function GET(request:Request){
 try {
  const url=new URL(request.url),db=getDb();
  const listingId=Number(url.searchParams.get("listingId"));
  if(listingId){
   const profile=await requireProfile(request);
   const [listing]=await db.select().from(listings).where(eq(listings.id,listingId)).limit(1);
   if(!listing || listing.isLocked && listing.ownerId!==profile.id && !profile.canEditAllListings)return Response.json({error:"Listing unavailable."},{status:404});
   const rows=await db.select().from(listingPhotos).where(and(eq(listingPhotos.listingId,listingId),isVideo)).orderBy(asc(listingPhotos.id));
   return Response.json({videos:rows.map(r=>({id:r.id,url:`/api/videos?id=${r.id}`,filename:r.filename,mimeType:r.mimeType}))});
  }
  const id=Number(url.searchParams.get("id"));
  const [row]=await db.select({media:listingPhotos,ownerId:listings.ownerId,locked:listings.isLocked}).from(listingPhotos).innerJoin(listings,eq(listingPhotos.listingId,listings.id)).where(and(eq(listingPhotos.id,id),isVideo)).limit(1);
  if(!row)return new Response("Not found",{status:404});
  const profile=await getSessionProfile(request);
  if(row.locked && profile?.id!==row.ownerId && !profile?.canEditAllListings)return new Response("Private video",{status:403});
  const bucket=getRuntimeEnv().BUCKET,meta=await bucket.head(row.media.objectKey);
  if(!meta)return new Response("Not found",{status:404});
  const range=videoRange(request.headers.get("range"),meta.size);
  if(range===false)return new Response(null,{status:416,headers:{"content-range":`bytes */${meta.size}`}});
  const object=await bucket.get(row.media.objectKey,range?{range}:undefined);
  if(!object)return new Response("Not found",{status:404});
  return new Response(object.body,{status:range?206:200,headers:{"content-type":row.media.mimeType,"content-length":String(range?.length??meta.size),"accept-ranges":"bytes","cache-control":"private, no-store","x-content-type-options":"nosniff",...(range?{"content-range":`bytes ${range.offset}-${range.offset+range.length-1}/${meta.size}`}:{})}});
 }catch(error){if(error instanceof Response)return error;return Response.json({error:"Unable to load video."},{status:500});}
}
export async function POST(request:Request){
 try{
  const profile=await requireProfile(request);
  if(Number(request.headers.get("content-length"))>MAX_VIDEO_BYTES+65536)return Response.json({error:"Maximum video size is 25 MB."},{status:413});
  const form=await request.formData(),listingId=Number(form.get("listingId")),file=form.get("video");
  if(!(file instanceof File)||!file.size||!VIDEO_TYPES.includes(file.type))return Response.json({error:"Choose an MP4 or WebM video."},{status:415});
  if(file.size>MAX_VIDEO_BYTES)return Response.json({error:"Maximum video size is 25 MB."},{status:413});
  if(!await validVideoHeader(file))return Response.json({error:"This file is not a valid MP4 or WebM video."},{status:415});
  const db=getDb();const [listing]=await db.select().from(listings).where(and(eq(listings.id,listingId),(profile.canEditAllListings ? undefined : eq(listings.ownerId,profile.id)))).limit(1);
  if(!listing)return Response.json({error:"Only the listing uploader can add videos."},{status:403});
  const filename=file.name.slice(0,160),objectKey=`private/${profile.id}/${listingId}/${crypto.randomUUID()}-${filename.replace(/[^a-zA-Z0-9._-]/g,'-')}`;
  const bucket=getRuntimeEnv().BUCKET;await bucket.put(objectKey,file.stream(),{httpMetadata:{contentType:file.type}});
  try{const [row]=await db.insert(listingPhotos).values({listingId,ownerId:profile.id,objectKey,filename,mimeType:file.type,category:"Video",isCover:false,sortOrder:0}).returning({id:listingPhotos.id});return Response.json({video:{id:row.id,url:`/api/videos?id=${row.id}`,filename,mimeType:file.type}},{status:201});}catch(e){await bucket.delete(objectKey);throw e;}
 }catch(error){if(error instanceof Response)return error;return Response.json({error:"Unable to upload video. Please retry."},{status:500});}
}
export async function DELETE(request:Request){
 try{const profile=await requireProfile(request),{id}=await request.json() as {id:number};const db=getDb();const [row]=await db.select({media:listingPhotos}).from(listingPhotos).innerJoin(listings,eq(listingPhotos.listingId,listings.id)).where(and(eq(listingPhotos.id,Number(id)),(profile.canEditAllListings ? undefined : eq(listings.ownerId,profile.id)),isVideo)).limit(1);if(!row)return Response.json({error:"Only the listing uploader can delete this video."},{status:403});await getRuntimeEnv().BUCKET.delete(row.media.objectKey);await db.delete(listingPhotos).where(eq(listingPhotos.id,row.media.id));return Response.json({deleted:true});}catch(error){if(error instanceof Response)return error;return Response.json({error:"Unable to delete video."},{status:500});}
}

export async function PATCH(request:Request){
 try{const profile=await requireProfile(request),{id}=await request.json() as {id:number};const db=getDb();const [row]=await db.select({media:listingPhotos}).from(listingPhotos).innerJoin(listings,eq(listingPhotos.listingId,listings.id)).where(and(eq(listingPhotos.id,Number(id)),(profile.canEditAllListings ? undefined : eq(listings.ownerId,profile.id)),isVideo)).limit(1);if(!row)return Response.json({error:"Only the listing uploader can change its cover."},{status:403});await db.update(listingPhotos).set({isCover:false}).where(eq(listingPhotos.listingId,row.media.listingId));await db.update(listingPhotos).set({isCover:true}).where(eq(listingPhotos.id,row.media.id));return Response.json({url:`/api/videos?id=${row.media.id}`});}catch(error){if(error instanceof Response)return error;return Response.json({error:"Unable to set video cover."},{status:500});}
}
