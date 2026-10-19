/** Local OCR: only runtime assets are fetched; the image stays in the browser. */
export async function importPropertyImage(file:File,progress:(message:string)=>void){
 if(!/image\/(?:jpeg|png|webp)/i.test(file.type)&&! /\.(?:jpe?g|png|webp)$/i.test(file.name))throw Error('Please choose a JPG, PNG or WebP image.');
 if(file.size>25*1024*1024)throw Error('Please use an image smaller than 25 MB.');
 const bitmap=await createImageBitmap(file).catch(()=>{throw Error('This image could not be opened. Please export it as JPG or PNG.');});
 const scale=Math.min(1,2800/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 const ctx=canvas.getContext('2d');if(!ctx){bitmap.close();throw Error('Image reading is not supported by this browser.');}
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 let worker:Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>>|undefined;let expired=false;let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  const job=async()=>{
   const {createWorker,PSM}=await import('tesseract.js');
   worker=await createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr',langPath:'/ocr',workerBlobURL:false,logger:m=>progress(m.status==='recognizing text'?`Reading image text… ${Math.round(m.progress*100)}%`:'Preparing image text reader…')});
   if(expired){await worker.terminate();throw Error('Image reading timed out.');}
   await worker.setParameters({tessedit_pageseg_mode:PSM.AUTO});
   const {data}=await worker.recognize(canvas);
   const raw=data.text.trim();
   return {raw,files:[file],message:raw?'Image attached and text added to the template preview. Check prices, sizes and spelling before approving. The full image is attached; individual pictures within a flyer are not separated.':'Image attached. No readable text found; add the property details below.'};
  };
  return await Promise.race([job(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('Image reading timed out.'));},90000);})]);
 }catch{
  return {raw:'',files:[file],message:'Image attached, but text could not be read. Paste its details below or try a clearer image.'};
 }finally{if(timer)clearTimeout(timer);if(worker)await worker.terminate();canvas.width=canvas.height=1;}
}
