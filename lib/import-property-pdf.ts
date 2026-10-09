type PdfImage={width:number;height:number;bitmap?:ImageBitmap;data?:Uint8Array|Uint8ClampedArray;kind?:number};
export async function importPropertyPdf(file:File,progress:(message:string)=>void){
 if(file.size>50*1024*1024)throw Error('Please use a PDF smaller than 50 MB.');
 const pdfjs=await import('pdfjs-dist');pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
 const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false});
 const files:File[]=[],text:string[]=[],seen=new Set<string>();let skipped=0;
 try{
  const doc=await task.promise;if(doc.numPages>50)throw Error('Please split PDFs longer than 50 pages before importing.');
  for(let n=1;n<=doc.numPages;n++){
   progress(`Reading PDF page ${n} of ${doc.numPages}…`);
   const page=await doc.getPage(n),content=await page.getTextContent();let line='',lastY:number|undefined;
   for(const item of content.items){if(!('str' in item))continue;const y=item.transform[5];if(lastY!==undefined&&Math.abs(y-lastY)>4&&line){text.push(line.trim());line='';}line+=(line?' ':'')+item.str;lastY=y;if(item.hasEOL){text.push(line.trim());line='';}}
   if(line.trim())text.push(line.trim());text.push('');
   const ops=await page.getOperatorList();
   for(let i=0;i<ops.fnArray.length;i++){
    const op=ops.fnArray[i];if(op!==pdfjs.OPS.paintImageXObject&&op!==pdfjs.OPS.paintInlineImageXObject&&op!==pdfjs.OPS.paintImageXObjectRepeat)continue;
    try{
     const arg=ops.argsArray[i][0];const img:PdfImage=typeof arg==='string'?await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Image decoding timed out')),8000);(arg.startsWith('g_')?page.commonObjs:page.objs).get(arg,(value:PdfImage)=>{clearTimeout(timer);resolve(value);});}):arg;
     if(!img||img.width<100||img.height<100)continue;
     if(img.width*img.height>30000000||files.length>=100){skipped++;continue;}
     const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
     if(img.bitmap)ctx.drawImage(img.bitmap,0,0);
     else if(img.data){const pixels=new Uint8ClampedArray(img.width*img.height*4);
      for(let p=0;p<img.width*img.height;p++){const j=p*4;if(img.kind===3){pixels.set(img.data.subarray(j,j+4),j);}else if(img.kind===2){pixels[j]=img.data[p*3];pixels[j+1]=img.data[p*3+1];pixels[j+2]=img.data[p*3+2];pixels[j+3]=255;}else{const row=Math.floor(p/img.width),col=p%img.width,v=(img.data[row*Math.ceil(img.width/8)+(col>>3)]>>(7-col%8)&1)*255;pixels[j]=pixels[j+1]=pixels[j+2]=v;pixels[j+3]=255;}}
      ctx.putImageData(new ImageData(pixels,img.width,img.height),0,0);
     }else throw Error('Unsupported image');
     const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(v=>v?resolve(v):reject(Error('Image conversion failed')),'image/png'));
     const bytes=await blob.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('');
     canvas.width=canvas.height=1;if(seen.has(hash))continue;seen.add(hash);
     files.push(new File([blob],`${file.name.replace(/\.pdf$/i,'')}-page-${n}-photo-${files.length+1}.png`,{type:'image/png'}));
    }catch{skipped++;}
   }
   page.cleanup();
  }
  const raw=text.join('\n').trim();
  return {raw,files,message:`Imported ${doc.numPages} page(s), ${files.length} image(s). ${raw?'Details are ready in the template preview.':'No selectable text found. This PDF may be scanned; paste its details manually.'}${skipped?` ${skipped} image(s) could not be imported.`:''} Review images and remove any logos, maps or scanned pages you do not want.`};
 }catch(error){if(error instanceof Error&&error.name==='PasswordException')throw Error('This PDF is password protected. Please upload an unlocked copy.');throw error;}finally{await task.destroy();}
}
