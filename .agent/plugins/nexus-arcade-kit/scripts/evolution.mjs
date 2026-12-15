import {begin,record,progress,verify} from './iteration-history.mjs';
import {reconcile} from './spine-reconcile.mjs';
import {shaderJobs} from './shader-evolution.mjs';
export function evolve([cmd,root,file,...args]){
 if(cmd==='shaders')return shaderJobs([root,file,...args].filter(Boolean));
 if(cmd==='spine')return reconcile(root,file,...args);
 if(cmd==='verify')return verify(root,file);
 if(cmd==='init')begin(root,file);
 else if(cmd==='review'){
  const row=record(root,file);if(row.review.verdict!=='PASS')process.exitCode=2;
 }else if(cmd!=='status')throw Error('evolve init DIR SCOPE | review DIR REPORT | status DIR | verify DIR SHA256 | spine DIR PRIOR RELEASE OUTPUT | shaders PATH...');
 return progress(root);
}
