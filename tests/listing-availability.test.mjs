import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {isLeasedListing} from '../lib/listing-availability.ts';
const source=fs.readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
const ast=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const code=ast.statements.find(x=>x.name?.text==='isEligibleRequirementProperty').getText(ast);
const eligible=vm.runInNewContext(ts.transpileModule(code+';isEligibleRequirementProperty',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,{isLeasedListing,hasRecordValue:()=>false,canonicalPropertyCategory:()=> 'Not provided',requirementKind:()=> 'generic'});
test('leased records are excluded before client match scoring, with case and whitespace normalization',()=>{
 for(const status of ['Leased','LEASED',' leased '])assert.equal(eligible({status},{preferredProjects:[]}),false);
 for(const status of ['Active','For Lease',undefined])assert.equal(eligible({status},{preferredProjects:[]}),true);
});
