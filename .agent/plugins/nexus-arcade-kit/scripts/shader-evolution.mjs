import assert from 'node:assert/strict';
import {sha,text} from './scope-contract.mjs';
export function shaderJobs(shaders){
 const seen=new Set();
 return shaders.map(shader=>{
  text(shader);assert(!seen.has(shader));seen.add(shader);
  return {role:'shader',shader,worker:'shader-'+sha(shader).slice(0,12),freshContext:true,
   phases:['align','plan','execute','review','reiterate'],
   prompt:'Read the pinned shader and Luminary framework guide. Use Lumina Kit then Borg Kit. Which fidelity and GPU cost issue is visible in '+shader+'? Align first. Preserve bindings, color space, scale and fallback.'};
 });
}
export function shaderReview(s,r,read){
 assert.equal(r.shader,s.shader);assert.equal(r.worker,s.worker);
 for(const k of ['guide','lumina','borg','device','scene','fidelity','fallback','bindings'])text(r[k],k);
 const a=JSON.parse(read(r.before)),b=JSON.parse(read(r.after));
 for(const k of ['device','scene','resolution','camera','quality','sampleFrames']){
  assert(a[k]);assert.deepEqual(a[k],b[k],'Unmatched '+k);
 }
 assert(a.sampleFrames>=30&&a.device===r.device&&a.scene===r.scene);
 assert(sha(read(a.image))!==sha(read(b.image)),'Matched captures required');
 assert(b.gpuP95ms>0&&b.gpuP95ms<a.gpuP95ms&&r.independentFidelityPass===true,'Review shader again');
}
