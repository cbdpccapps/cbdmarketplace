import test from 'node:test';
import assert from 'node:assert/strict';
import {pastedVideoFile,MAX_VIDEO_BYTES,VIDEO_TYPES} from '../lib/listing-video.ts';
test('clipboard video files with missing browser MIME retain content and gain a supported type',async()=>{
 for(const [name,type] of [['tour.MP4','video/mp4'],['tour.webm','video/webm']]){const original=new File(['video content'],name,{type:'application/octet-stream'});const normalized=pastedVideoFile(original);assert.equal(normalized.type,type);assert.equal(normalized.name,name);assert.equal(await normalized.text(),'video content');assert.ok(VIDEO_TYPES.includes(normalized.type));}
 const image=new File(['image'],'image.png',{type:'image/png'});assert.equal(pastedVideoFile(image),image);
 const unsupported=new File(['file'],'file.mov');assert.equal(pastedVideoFile(unsupported).type,'');assert.equal(MAX_VIDEO_BYTES,25*1024*1024);
});
import {normalizePastedMedia} from '../lib/listing-video.ts';
test('unnamed binary clipboard video is recognized without inventing a video from a WeChat reference',async()=>{
 const bytes=new Uint8Array([0,0,0,12,102,116,121,112,105,115,111,109]);
 const result=await normalizePastedMedia(new File([bytes],'clipboard',{type:'application/octet-stream'}));assert.equal(result.type,'video/mp4');assert.equal(result.name,'clipboard.mp4');assert.equal(result.size,bytes.length);
 const link=new File(['wechat://video/reference'],'clipboard',{type:'text/plain'});assert.equal(await normalizePastedMedia(link),link);
});
import {videoUploadError} from '../lib/listing-video.ts';
test('upload errors retain useful HTTP failures even when the framework returns plain text',()=>{
 assert.match(videoUploadError(413,'Payload Too Large'),/size/);
 assert.match(videoUploadError(401,'Unauthorized'),/Sign in/);
 assert.equal(videoUploadError(415,'{"error":"Choose an MP4 or WebM video."}'),'Choose an MP4 or WebM video.');
 assert.match(videoUploadError(502,'<html>Gateway error</html>'),/HTTP 502/);
});
