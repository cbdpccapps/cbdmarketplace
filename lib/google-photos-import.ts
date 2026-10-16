export function isGooglePhotosLink(value:string){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(u.hostname==='photos.app.goo.gl'||(u.hostname==='photos.google.com'&&u.pathname.startsWith('/share/')));}catch{return false;}
}
export function googlePhotosImages(html:string){
 const decoded=html.replace(/\\u003d/g,'=').replace(/\\u0026/g,'&').replace(/\\\//g,'/');
 // Album media paths only: exclude profile pictures, UI icons and tracking URLs.
 const bases=[...new Set(decoded.match(/https:\/\/lh\d+\.googleusercontent\.com\/(?:pw|p)\/[A-Za-z0-9_-]+/g)||[])];
 return {images:bases.slice(0,60).map(url=>`${url}=w2048-h2048-no`),found:bases.length};
}
export async function importGooglePhotos(url:string,fetcher:typeof fetch=fetch){
 let current=url;
 for(let step=0;step<6;step++){
  if(!isGooglePhotosLink(current))throw Error('Use a public Google Photos shared-album link.');
  const response=await fetcher(current,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'accept':'text/html'}});
  if(response.status>=300&&response.status<400){const location=response.headers.get('location');if(!location)break;current=new URL(location,current).href;continue;}
  if(!response.ok)throw Error('Google Photos could not open this album. Enable link sharing and try again.');
  const reader=response.body?.getReader();if(!reader)throw Error('Google Photos returned an empty page.');
  let bytes=0,html='';const decoder=new TextDecoder();
  while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.length;if(bytes>8_000_000){await reader.cancel();throw Error('This album page is too large. Please import a smaller shared album.');}html+=decoder.decode(part.value,{stream:true});}html+=decoder.decode();
  const result=googlePhotosImages(html);
  if(!result.images.length)throw Error('No accessible album photos found. Check public link sharing, or download the photos and upload them here.');
  return {rawText:'',images:result.images,imagesOnly:true,sourceUrl:url,notice:`Imported ${result.images.length} photos from the public album page. Review them before saving; large albums may expose only part of their contents.${result.found>60?' First 60 photos imported.':''}`};
 }
 throw Error('Unable to resolve this Google Photos share link. Please copy the album link again.');
}
