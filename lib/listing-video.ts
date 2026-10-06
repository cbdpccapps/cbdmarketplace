export const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
export const VIDEO_TYPES = ["video/mp4", "video/webm"];
export function videoUploadError(status:number, text:string):string {
 try { const data=JSON.parse(text); if(typeof data.error==='string')return data.error; } catch {}
 if(status===413)return "The server rejected this video's size. Videos must be 25 MB or smaller. Refresh the page and try again.";
 if(status===401)return "Your session has expired. Sign in again, then retry the video upload.";
 if(status===403)return "You do not have permission to upload to this listing. Sign in as its uploader.";
 return `Video upload failed (HTTP ${status}). Please retry. If it continues, report this code.`;
}
export function videoRange(header:string|null,size:number): {offset:number;length:number}|null|false {
 if(!header)return null;
 const match=/^bytes=(\d*)-(\d*)$/.exec(header);
 if(!match || (!match[1]&&!match[2]))return false;
 let start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
 const end=match[1]?(match[2]?Math.min(Number(match[2]),size-1):size-1):size-1;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return false;
 return {offset:start,length:end-start+1};
}
export async function validVideoHeader(file:File){
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 return file.type==='video/mp4' ? bytes.length>=12 && String.fromCharCode(...bytes.slice(4,8))==='ftyp' : file.type==='video/webm' && bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3;
}

export function pastedVideoFile(file:File):File {
 if(file.type && file.type!=='application/octet-stream')return file;
 const type=/\.mp4$/i.test(file.name)?'video/mp4':/\.webm$/i.test(file.name)?'video/webm':'';
 return type?new File([file],file.name,{type,lastModified:file.lastModified}):file;
}

// Some desktop apps expose video bytes without a filename or useful MIME type.
export async function normalizePastedMedia(file:File):Promise<File>{
 const named=pastedVideoFile(file);
 if(named.type.startsWith('image/')||VIDEO_TYPES.includes(named.type))return named;
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const type=bytes.length>=12&&String.fromCharCode(...bytes.slice(4,8))==='ftyp'?'video/mp4':bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3?'video/webm':'';
 return type?new File([file],/\.(mp4|webm)$/i.test(file.name)?file.name:`${file.name||'pasted-video'}.${type.split('/')[1]}`,{type,lastModified:file.lastModified}):named;
}
