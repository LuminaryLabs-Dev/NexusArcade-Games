import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {engineRef} from './project-package.mjs';
const tasks={
 input:['interaction/input','Normalize device input to actions before simulation'],
 order:['runtime','Own the clock, phase ordering and events'],
 movement:['simulation/motion','Apply motion once per fixed step'],
 contacts:['physics','Resolve contacts in consistent world units'],
 transforms:['spatial','Keep one world transform per actor'],
 world:['world','Manage world data and boundaries'],
 camera:['camera','Project world space to the viewport'],
 models:['asset','Resolve declared package resources'],
 light:['lighting','Apply lighting after transforms'],
 surface:['material','Choose material parameters and units'],
 instances:['render/buffer/instance','Batch visual instances after simulation'],
 profiling:['diagnostics','Measure the same scene and device']
};
export function discover(file){
 const d=file?JSON.parse(readFileSync(file)):null;
 const vendor=Array.isArray(d?.exports);
 if(d)assert(vendor?d.repository==='LuminaryLabs-Dev/NexusEngine':d.name==='nexusengine'&&d.exports,'Supply NexusEngine package.json or vendor provenance');
 const routes=Object.entries(tasks).map(([task,[domain,use]])=>{
  const key='./domains/'+domain;
  return {task,domain,use,entry:d&&!vendor&&Object.hasOwn(d.exports,key)?'nexusengine/'+key.slice(2):null};
 });
 return {configuredScenePin:engineRef,revision:d?.commit??d?.gitHead??null,packageVersion:d?.version??null,
  inventory:vendor?'vendor':d?'package':'guide',routes,availableVendorExports:vendor?d.exports:[],
  discovery:'Read package.json exports, then the domain manifest and public kit examples. Confirm against the consuming host before import.',
  particles:'Use a local cosmetic pool. Batch with render/buffer/instance only if exposed and supported. No particle domain assumed.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)
 console.log(JSON.stringify(discover(process.argv[2]),null,2));
