import {MAX_VIDEO_BYTES} from './listing-video';

/** Local, full-length transcode. Never upload an oversized or truncated result. */
export async function compressVideo(file:File,onProgress:(message:string)=>void,signal?:AbortSignal):Promise<File>{
 if(file.size<=MAX_VIDEO_BYTES)return file;
 if(typeof MediaRecorder==='undefined')throw Error('This browser cannot compress videos. Use Chrome or Edge, or upload a video under 25 MB.');
 const mime=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
 if(!mime)throw Error('Video compression is unavailable in this browser. Use Chrome or Edge.');
 const video=document.createElement('video') as HTMLVideoElement & {captureStream?:()=>MediaStream};
 const url=URL.createObjectURL(file);video.src=url;video.muted=true;video.playsInline=true;video.preload='auto';
 const wait=(name:string)=>new Promise<void>((resolve,reject)=>{
  const done=()=>{clearTimeout(timer);video.removeEventListener(name,ok);video.removeEventListener('error',bad);signal?.removeEventListener('abort',bad);};
  const ok=()=>{done();resolve();};const bad=()=>{done();reject(Error(signal?.aborted?'Compression cancelled.':'This video cannot be decoded. Try an H.264 MP4 video.'));};
  const timer=setTimeout(bad,30000);video.addEventListener(name,ok,{once:true});video.addEventListener('error',bad,{once:true});signal?.addEventListener('abort',bad,{once:true});if(signal?.aborted)bad();
 });
 try{
  onProgress(`Preparing ${file.name} for compression…`);await wait('loadedmetadata');
  if(!Number.isFinite(video.duration)){const seeking=wait('seeked');video.currentTime=1e10;await seeking;}
  const duration=video.duration;
  if(!Number.isFinite(duration)||duration<=0||!video.captureStream)throw Error('Cannot determine this video’s length or capture it. Try an H.264 MP4 video in Chrome or Edge.');
  for(let attempt=0;attempt<2;attempt++){
   if(signal?.aborted)throw Error('Compression cancelled.');
   if(video.currentTime!==0){const seeking=wait('seeked');video.currentTime=0;await seeking;}
   const budget=Math.floor(MAX_VIDEO_BYTES*8*0.8/duration*Math.pow(0.55,attempt));
   if(budget<100000)throw Error('This video is too long to fit within 25 MB at usable quality. Please shorten it or split it into separate videos.');
   // Capture original video AND audio tracks. Muting only silences local playback.
   const stream=video.captureStream();
   const result=await new Promise<Blob>((resolve,reject)=>{
    const parts:Blob[]=[];let size=0,settled=false,recorder:MediaRecorder;
    const fail=(message:string)=>{if(settled)return;settled=true;cleanup();reject(Error(message));};
    const abort=()=>fail('Compression cancelled.');
    const timer=setTimeout(()=>fail('Compression took too long. Keep this tab open and try again.'),duration*2000+60000);
    const tick=setInterval(()=>onProgress(`Compressing ${file.name} · ${Math.min(99,Math.round(video.currentTime/duration*100))}%${attempt?' · smaller version':''}. Keep this tab open.`),500);
    function cleanup(){clearTimeout(timer);clearInterval(tick);signal?.removeEventListener('abort',abort);video.onended=null;video.onerror=null;video.pause();if(recorder?.state==='recording')recorder.stop();stream.getTracks().forEach(t=>t.stop());}
    try{
     recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:budget-64000,audioBitsPerSecond:64000});
     recorder.ondataavailable=e=>{if(e.data.size){size+=e.data.size;parts.push(e.data);if(size>MAX_VIDEO_BYTES*1.1)fail('The compressed video is still too large. Please shorten it and try again.');}};
     recorder.onerror=()=>fail('The browser could not compress this video. Try another MP4 file.');
     recorder.onstop=()=>{if(settled)return;settled=true;cleanup();resolve(new Blob(parts,{type:'video/webm'}));};
     video.onended=()=>{if(recorder.state==='recording')recorder.stop();};video.onerror=()=>fail('Video decoding failed during compression.');
     signal?.addEventListener('abort',abort,{once:true});
     recorder.start(1000);void video.play().catch(()=>fail('Unable to play this video for compression. Please try again.'));
    }catch{fail('Video compression is not supported for this file in your browser.');}
   });
   if(result.size>0&&result.size<=MAX_VIDEO_BYTES){onProgress(`Compressed to ${(result.size/1024/1024).toFixed(1)} MB. Ready to upload.`);return new File([result],file.name.replace(/\.[^.]+$/,'')+'-compressed.webm',{type:'video/webm'});}
  }
  throw Error('This video could not be reduced below 25 MB. Please shorten it and try again.');
 }finally{video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
}
