import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
if(process.platform!=='win32'){
 const result=spawnSync('bash',['scripts/build-verified.sh'],{stdio:'inherit'});process.exit(result.status??1);
}
const result=spawnSync(process.execPath,['node_modules/vinext/dist/cli.js','build'],{stdio:'inherit',timeout:600000});
if(result.error)throw result.error;
if(result.status!==0)process.exit(result.status??1);
JSON.parse(await readFile('dist/.openai/hosting.json','utf8'));
const {default:worker}=await import(pathToFileURL(path.resolve('dist/server/index.js')).href);
if(typeof worker?.fetch!=='function')throw new Error('Missing Worker fetch export');
console.log('Validated Sites Worker and hosting manifest.');


