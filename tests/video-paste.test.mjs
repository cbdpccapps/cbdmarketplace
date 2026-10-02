import test from 'node:test';
import assert from 'node:assert/strict';
import {pastedVideoFile,MAX_VIDEO_BYTES,VIDEO_TYPES} from '../lib/listing-video.ts';
test('clipboard video files with missing browser MIME retain content and gain a supported type',async()=>{
 for(const [name,type] of [['tour.MP4','video/mp4'],['tour.webm','video/webm']]){const original=new File(['video content'],name,{type:'application/octet-stream'});const normalized=pastedVideoFile(original);assert.equal(normalized.type,type);assert.equal(normalized.name,name);assert.equal(await normalized.text(),'video content');assert.ok(VIDEO_TYPES.includes(normalized.type));}
 const image=new File(['image'],'image.png',{type:'image/png'});assert.equal(pastedVideoFile(image),image);
 const unsupported=new File(['file'],'file.mov');assert.equal(pastedVideoFile(unsupported).type,'');assert.equal(MAX_VIDEO_BYTES,25*1024*1024);
});
