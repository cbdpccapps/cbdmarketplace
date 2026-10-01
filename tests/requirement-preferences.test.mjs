import test from 'node:test';
import assert from 'node:assert/strict';
import {extractRequirementPreferences,bedroomRange,matchesBedroomRange,samePreferredProject,cleanPreferredProjects} from '../lib/requirement-preferences.ts';
const raw=`𝗨𝗻𝗶𝘁 𝗥𝗲𝗾𝘂𝗶𝗿𝗲𝗺𝗲𝗻𝘁: 2BR–3BR
𝗣𝗿𝗲𝗳𝗲𝗿𝗿𝗲𝗱 𝗕𝘂𝗶𝗹𝗱𝗶𝗻𝗴𝘀:
◽ The Seasons
◽ Grand Hyatt South Tower
◽ The Verve
◽ Park Triangle Residences
◽ Uptown Parksuites
𝗕𝘂𝗱𝗴𝗲𝘁: Maximum ₱180,000/month
𝗢𝗰𝗰𝘂𝗽𝗮𝗻𝘁𝘀: 2 persons`;
test('bold client example extracts inclusive bedrooms and all preferred projects',()=>{
 const p=extractRequirementPreferences(raw); assert.equal(p.bedrooms,2);assert.equal(p.bedroomsMax,3);assert.equal(p.preferredProjects.length,5);
 for(const n of [2,3])assert.ok(matchesBedroomRange(n,p));for(const n of [0,1,4,null,undefined])assert.equal(matchesBedroomRange(n,p),false);
});
test('manual exact and cleared bedroom edits override original pasted range',()=>{
 assert.deepEqual(bedroomRange({bedrooms:2,bedroomsMax:2,rawText:raw}),{min:2,max:2});
 assert.deepEqual(bedroomRange({bedrooms:null,bedroomsMax:null,unitRequirement:'Any bedrooms',rawText:raw}),{min:null,max:null});
 assert.deepEqual(bedroomRange({bedrooms:2,rawText:raw}),{min:2,max:3});
 assert.equal(extractRequirementPreferences('2 to 3 bedrooms').bedroomsMax,3);
});
test('recognized project variants match without admitting neighboring projects',()=>{
 for(const [a,b] of [['The Seasons Residences','The Seasons'],['Grand Hyatt South Residences','Grand Hyatt South Tower'],['Verve Residences','The Verve'],['Uptown Park Suites','Uptown Parksuites']])assert.ok(samePreferredProject(a,b),`${a}/${b}`);
 assert.equal(samePreferredProject('Park West','Park Triangle Residences'),false);
 assert.equal(samePreferredProject('','The Seasons'),false);
 assert.equal(cleanPreferredProjects(['The Seasons','The Seasons Residences','Custom Project']).length,2);
});
