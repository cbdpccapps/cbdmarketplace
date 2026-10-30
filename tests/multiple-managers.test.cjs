const {test}=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const result=buildSync({stdin:{contents:"export * from './lib/listing-managers';export {frequentManagers} from './lib/listing-fields';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false}),m={exports:{}};new Function('module','exports',result.outputFiles[0].text)(m,m.exports);const {managerNames,hasManager,frequentManagers}=m.exports;
test('multiple manager names remain individual, unique and searchable',()=>{
 assert.deepEqual(managerNames('Mae; Nichole','mae\nArthur'),['mae','Nichole','Arthur']);
 assert(hasManager('Mae; Nichole','nichole'));assert(!hasManager('Mae; Nichole','Nic'));
 assert.deepEqual(frequentManagers([{manager:'Mae; Nichole'},{manager:'Arthur; Mae'}],[]),['Mae','Arthur','Nichole']);
});
