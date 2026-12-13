import {readdir,readFile,lstat} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export async function siblings(parent){
 const rows=[];
 for(const d of await readdir(parent,{withFileTypes:true})){
  if(!d.isDirectory())continue;
  const dir=join(parent,d.name);
  for(const rel of ['trial-id.json','Spine.json','candidate/install/game.json','install/game.json']){
   const path=join(dir,rel);
   let s;
   try{
    if(!(await lstat(path)).isFile())continue;
    s=JSON.parse(await readFile(path,'utf8'));
   }catch(e){if(e.code==='ENOENT')continue;throw e}
   const id=s.nxaId??s.gameId??s.identity?.id??s.id;
   if(/^NXA-\d{6}$/.test(id))rows.push({dir,id,slug:s.slug??s.game,rel});
  }
 }
 return rows;
}
export async function suggest(dir,parent){
 const occupied=new Set((await siblings(parent)).map(r=>r.id));
 const n=createHash('sha256').update(dir).digest().readUInt32BE();
 for(let i=0;i<100000;i++){
  const id='NXA-'+(900000+(n+i)%100000);
  if(!occupied.has(id))return id;
 }
 throw Error('No temporary trial number available');
}
