import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,cpSync,rmSync,appendFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const verify=dir=>execFileSync(process.execPath,[fileURLToPath(new URL('sign-interface.mjs',import.meta.url)),'verify',dir],{stdio:'pipe'});
test('release verifier rejects modified code, descriptors and extra files',()=>{
 const root=mkdtempSync(join(tmpdir(),'arcade-release-'));
 try{
  const dir=join(root,'candidate');
  for(const s of ['switchyard','cloud-pockets','orbit-swap'])verify(fileURLToPath(new URL('../games/'+s,import.meta.url)));
  for(const change of ['sim.mjs','game.nexus','extra.mjs']){
   for(const folder of ['build','source']){
    cpSync(new URL('../games/orbit-swap/'+folder,import.meta.url),join(dir,folder),{recursive:true});
    const f=join(dir,folder,change);
    if(change==='game.nexus'){
     const d=JSON.parse(readFileSync(f));d.saveNamespace+='-changed';writeFileSync(f,JSON.stringify(d));
    }else appendFileSync(f,'\n// modified');
   }
   assert.throws(()=>verify(dir));
  }
 }finally{rmSync(root,{recursive:true,force:true})}
});
