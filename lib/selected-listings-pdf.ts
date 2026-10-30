import {createListingOnePager,photoPagesPdf,type OnePagerProperty} from './listing-one-pager';
/** Render sequentially so only one listing's full-size photos are decoded at a time. */
export async function selectedListingsPdf(properties:OnePagerProperty[],onProgress:(done:number,total:number)=>void,signal?:AbortSignal){
 if(!properties.length)throw Error('Select at least one listing.');
 const pages:Uint8Array[]=[],seen=new Set<number>();let width=0,height=0,shortened=0;
 const selected=properties.filter(p=>!seen.has(p.id)&&!!seen.add(p.id));
 for(const property of selected){
  signal?.throwIfAborted();onProgress(pages.length,selected.length);
  try{
   const result=await createListingOnePager(property);
   signal?.throwIfAborted();pages.push(result.jpeg);width=result.width;height=result.height;if(result.omitted)shortened++;
  }catch(error){if(signal?.aborted)throw error;throw Error(`Unable to prepare “${property.title}”. ${error instanceof Error?error.message:'Please retry.'}`);}
  await new Promise(resolve=>setTimeout(resolve,0));
 }
 signal?.throwIfAborted();onProgress(pages.length,selected.length);
 return {bytes:photoPagesPdf(pages,width,height),count:pages.length,shortened};
}
