const thumbnails=new Map<string,Promise<string>>();
export function videoThumbnail(url:string):Promise<string>{
 const cached=thumbnails.get(url);if(cached)return cached;
 const task=new Promise<string>((resolve,reject)=>{
  const video=document.createElement('video');video.muted=true;video.playsInline=true;video.preload='auto';
  let finished=false;const timer=setTimeout(()=>finish(new Error('Video thumbnail unavailable')),20000);
  function finish(error?:Error,image?:string){if(finished)return;finished=true;clearTimeout(timer);video.onloadeddata=null;video.onseeked=null;video.onerror=null;video.pause();video.removeAttribute('src');video.load();error?reject(error):resolve(image!);}
  function capture(){try{if(!video.videoWidth)return;const canvas=document.createElement('canvas');canvas.width=Math.min(640,video.videoWidth);canvas.height=Math.round(canvas.width*video.videoHeight/video.videoWidth);const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');ctx.drawImage(video,0,0,canvas.width,canvas.height);finish(undefined,canvas.toDataURL('image/jpeg',0.8));}catch(e){finish(e instanceof Error?e:Error('Thumbnail unavailable'));}}
  video.onloadeddata=()=>{const time=Number.isFinite(video.duration)?Math.min(1,video.duration/3):0;if(time>0.01){video.onseeked=capture;video.currentTime=time;}else capture();};video.onerror=()=>finish(Error('Video could not be decoded'));video.src=url;video.load();
 });
 thumbnails.set(url,task);task.catch(()=>thumbnails.delete(url));if(thumbnails.size>60)thumbnails.delete(thumbnails.keys().next().value!);return task;
}
