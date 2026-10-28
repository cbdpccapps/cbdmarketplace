import jpeg from 'jpeg-js';
import {decode as decodePng} from 'fast-png';
export const thumbnailKey=(key:string)=>`${key}.card-v1.jpg`;

// Work within the Worker memory budget; unsupported originals retain their normal URL response.
export function createCardThumbnail(bytes:Uint8Array,mime:string):Uint8Array|null{
 if(bytes.length>8_000_000)return null;
 let width:number,height:number,data:Uint8Array|Uint8ClampedArray,channels:number;
 try{
  if(/image\/jpe?g/i.test(mime)){
   // Preserve browser EXIF rotation for originals that have not been normalized on upload.
   for(let i=2;i+10<bytes.length;){
    if(bytes[i]!==255)break;const marker=bytes[i+1];if(marker===218||marker===217)break;
    const length=(bytes[i+2]<<8)|bytes[i+3];if(length<2)break;
    if(marker===225&&bytes[i+4]===69&&bytes[i+5]===120&&bytes[i+6]===105&&bytes[i+7]===102)return null;
    i+=length+2;
   }
   const image=jpeg.decode(bytes,{useTArray:true,formatAsRGBA:true,maxResolutionInMP:4,maxMemoryUsageInMB:48});
   ({width,height,data}=image);channels=4;
  }else if(mime==='image/png'){
   if(bytes.length<26)return null;
   const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
   if(view.getUint32(16)*view.getUint32(20)>4_000_000||bytes[24]!==8||![2,6].includes(bytes[25]))return null;
   const image=decodePng(bytes);({width,height}=image);channels=image.channels;data=image.data as Uint8Array;
  }else return null;
  const scale=Math.min(1,480/Math.max(width,height)),w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
  const pixels=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const sx=Math.min(width-1,(x+.5)*width/w-.5),sy=Math.min(height-1,(y+.5)*height/h-.5);
   const x0=Math.max(0,Math.floor(sx)),y0=Math.max(0,Math.floor(sy)),x1=Math.min(width-1,x0+1),y1=Math.min(height-1,y0+1),fx=sx-x0,fy=sy-y0;
   const dst=(y*w+x)*4;
   const sample=(c:number)=>{
    const at=(xx:number,yy:number)=>{const i=(yy*width+xx)*channels;const a=channels===4?data[i+3]/255:1;return data[i+c]*a+255*(1-a);};
    return at(x0,y0)*(1-fx)*(1-fy)+at(x1,y0)*fx*(1-fy)+at(x0,y1)*(1-fx)*fy+at(x1,y1)*fx*fy;
   };
   for(let c=0;c<3;c++)pixels[dst+c]=Math.round(sample(c));pixels[dst+3]=255;
  }
  const result=new Uint8Array(jpeg.encode({width:w,height:h,data:pixels},65).data);
  return result.length<bytes.length?result:null;
 }catch{return null;}
}
