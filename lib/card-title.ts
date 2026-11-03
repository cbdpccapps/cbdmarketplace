import {shortCardLocation} from './card-location';
import {detectProjectName} from './property-project';
import {listingUnitOptions} from './unit-options';
export function propertyCardTitle(p:{title:string;type?:string;location?:string;projectName?:string;rawText?:string;area?:number;beds?:number;furnishing?:string;floorLevel?:string;parking?:number}){
 const valid=(s?:string)=>s&&!/^(?:not provided|none|n\/a|unknown|—)$/i.test(s)?s:'';
 const raw=(p.rawText||'').normalize('NFKC');
 const project=valid(detectProjectName({...p,location:p.location||''}));
 const multi=listingUnitOptions(p);
 const beds=multi?.label==='Multiple unit options'?multi.details.replaceAll(' · ',' / '):p.beds?`${p.beds}-Bedroom`:'';
 const type=valid(p.type)||'Property';
 // Project, location and specifications each occupy their own readable segment.
 const location=shortCardLocation({...p,projectName:project||undefined});
 const place=[project,location].filter(Boolean).join(' | ');
 const heading=p.title.normalize('NFKC').replace(/^for\s+(?:sale|lease|rent)(?:\s*[/&]\s*(?:for\s+)?(?:sale|lease|rent))?\s*[|:–—-]\s*/i,'').split(/[|;\n]/)[0].trim();
 const headline=heading.split(/\s+[–—]\s+|\s+(?:at|in)\s+/i)[0];
 const safeHeadline=headline.length<=110&&!/\b(?:street|avenue|road|drive|boulevard|barangay|brgy|block)\b|#/i.test(headline)?headline:'';
 const main=project?`${beds?beds+' | ':''}${type} | ${place}`:[safeHeadline||[beds,type].filter(Boolean).join(' | '),location].filter(Boolean).join(' | ');
 const extras:string[]=[];
 if(p.area&&p.area>0&&!multi)extras.push(`${p.area.toLocaleString('en-US')} sqm`);
 const furnishing=valid(p.furnishing);if(furnishing&&furnishing.length<=40&&!main.toLowerCase().includes(furnishing.toLowerCase()))extras.push(furnishing);
 const floor=valid(p.floorLevel)||raw.match(/(?:floor level|available floor)\s*:\s*([^\n;]+)/i)?.[1];if(floor&&floor.length<=30&&!main.toLowerCase().includes(floor.toLowerCase()))extras.push(floor);
 if(p.parking&&p.parking>0&&!/parking/i.test(main))extras.push(`${p.parking} Parking`);
 return [main,...extras].join(' | ');
}
