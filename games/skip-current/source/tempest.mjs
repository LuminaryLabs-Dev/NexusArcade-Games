// Compile the published native scene into a separate release candidate.
// node source/tempest.mjs /path/to/published-v0.2.0/build
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const base=process.argv[2];
const digest=b=>createHash('sha256').update(b).digest('hex');
const canonical=v=>!v||typeof v!=='object'?v:Array.isArray(v)?v.map(canonical):Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));
const hash=v=>'sha256:'+digest(JSON.stringify(canonical(v)));
function read(file,sha){
 const raw=readFileSync(base+'/'+file);
 assert.equal(digest(raw),sha);
 return JSON.parse(raw);
}
const scene=read('scene.json','b9b48dd14ac13eb3af0e6b5ccb79e74e4f4d8ea90fc1a3438d196f7ba6a40943');
const descriptor=read('game.nexus','0465311139713750a9db42b6a570ccdcdc4ada204f4847cc6a6d956824c80084');
const p=scene.packet, node=name=>p.assembly.nodes.find(n=>n.name===name);
const previous=p.hash;
delete p.hash;
assert.equal(previous,hash(p));

const binding=name=>scene.bindings[node(name).id];
function decorate(shaft,draw){
assert.equal(p.assembly.nodes.filter(n=>n.meshId===shaft.meshId).length,1);
const mesh=p.meshes.find(m=>m.id===shaft.meshId),cube=structuredClone(mesh);
const {translation,scale}=shaft.transform;
const batches=new Map([[shaft.materials[0],[...mesh.indices]]]);
const round=x=>Math.round(x*1e6)/1e6;
const unit=v=>v.map(x=>round(x/Math.hypot(...v)));
function box(mat,x,y,z,w,h,d,a=0){
 const c=Math.cos(a),s=Math.sin(a),offset=mesh.positions.length/3;
 const rotate=([u,v,r])=>[u*c-v*s,u*s+v*c,r];
 if(!batches.has(mat))batches.set(mat,[]);
 for(let i=0;i<cube.positions.length/3;i++){
  const local=rotate(cube.positions.slice(3*i,3*i+3).map((v,j)=>v*[w,h,d][j]));
  const pos=local.map((v,j)=>round((v+[x,y,z][j]-translation[j])/scale[j]));
  pos.forEach((v,j)=>{
   mesh.bounds.min[j]=Math.min(v,mesh.bounds.min[j]);
   mesh.bounds.max[j]=Math.max(v,mesh.bounds.max[j]);
  });
  mesh.positions.push(...pos);
  mesh.normals.push(...unit(rotate(cube.normals.slice(i*3,i*3+3)).map((v,j)=>v*scale[j])));
  mesh.tangents.push(...unit(rotate(cube.tangents.slice(i*4,i*4+3)).map((v,j)=>v/scale[j])),cube.tangents[i*4+3]);
  mesh.sourceVertices.push('post-v'+(offset+i));
  mesh.sourceCorners.push('post-c'+(offset+i));
 }
 mesh.uvs.push(...cube.uvs);
 mesh.colors.push(...cube.colors);
 batches.get(mat).push(...cube.indices.map(n=>n+offset));
}

draw(box);
mesh.indices=[];mesh.groups=[];shaft.materials=[];
for(const [id,indices] of batches){
 mesh.groups.push({start:mesh.indices.length,count:indices.length,material:shaft.materials.length});
 shaft.materials.push(id);
 mesh.indices.push(...indices);
}
p.presentation.objects.find(o=>o.id===shaft.id).metadata.materialIds=shaft.materials;

}
const ink='material-e0c72bfe',red='material-8febe805',pink='material-a841f21f',blue='material-91e74c7c',pool='material-b1c7ea55';
const paint={floor:[.063,.058,.134],wash:[.011,.047,.119],white:[.99,.73,.39],amber:[1,.43,.015],mint:[.04,1,.65],[ink]:[.021,.016,.065],[red]:[.68,.043,.056],[pink]:[1,.094,.43],[blue]:[.072,.56,1],[pool]:[.027,.21,.31]};
for(const m of p.materials)if(paint[m.id]){
 m.pbr.baseColor=[...paint[m.id],1];m.presentation.color=paint[m.id];
 if(['mint',pink,blue,'amber'].includes(m.id))m.pbr.emissive=paint[m.id].map(x=>x*.26);
}
function tint(n,id){
 n.materials=[id];p.objects.find(o=>o.id===n.id).material.descriptorId=id;
 const view=p.presentation.objects.find(o=>o.id===n.id);view.metadata.materialIds=[id];view.materialId=id;
}
tint(node('Amber storm courier'),'mint');
tint(node('Relay recovery pad'),pool);
tint(node('Dry transmission ring'),'white');
binding('Centered dock camera').fov=42;
scene.settings.seconds=300;
function add(base,id,x,y,z,material,scale,changes={}){
 const b=node(base),n=structuredClone(b);
 n.id=id;n.name=id;n.transform.translation=[x,y,z];n.worldMatrix.splice(12,3,x,y,z);
 if(scale){n.transform.scale=scale;scale.forEach((v,i)=>n.worldMatrix[i*5]=v)}
 n.materials=[material];
 const o=structuredClone(p.objects.find(o=>o.id===b.id));
 o.id=id;o.transform.position=[x,y,z];o.material.descriptorId=material;
 if(scale)o.transform.scale=scale;
 const v=structuredClone(p.presentation.objects.find(o=>o.id===b.id));
 v.id=v.transformId=id;v.metadata.materialIds=[material];v.materialId=material;
 p.objects.push(o);p.presentation.objects.push(v);p.assembly.nodes.push(n);
 scene.bindings[id]={...scene.bindings[b.id],...changes};
}
const paths=[['Rose',pink,-2.52],['Sun','amber',0],['Rain',blue,2.52]];
const lanes=[];
for(const [idx,[name,material,x]]of paths.entries()){
 const notes=[name];
 for(const [i,z]of [[1,2.46],[2,-1.87]]){
  if(!x)notes.push(node('High relay '+i).id);
  else{
   const id='bell-'+idx+'-'+i;
   add('High relay '+i,id,x,1.37,z,material,null);
   notes.push(id);
  }
 }
 lanes.push(notes);
}
for(const side of [-1,1])for(const [i,z,d]of [[0,4.58,2.84],[1,.42,2.56],[2,-4.5,3.3]]){
 add('Start dock','wing-'+side+'-'+i,2.55*side,-.25,z,'floor',[1.92,.5,d]);
}
scene.arcadeSession={format:'storm-song/1',lanes,target:680,phrases:[[1,1],[0,1],[1,2],[2,0],[0,0],[2,2],[1,0],[0,2],[2,1]],memoryEvery:4};
decorate(node('Flooded trough'),box=>{
 box('wash',0,-2.04,0,31,.12,28);
 for(let i=0;i<29;i++){
  const x=i*.71-9.94, h=.24+(i*7%13)*.127;
  box(ink,x,-1.3+h/2,-8.82,.92,1.4+h,1.37);
  for(let j=0;j<2;j++)box(i%5===0?'amber':pool,x-.21+j*.34,h-.88,-8.12,.16,.18,.04);
 }
 for(let i=0;i<88;i++){
  const x=(i%2?1:-1)*(4.46+((i*43)%23)*.27),z=-7.21+((i*31)%47)*.317;
  box(i%7===0?'white':pool,x,-1.89,z,.27+(i%4)*.27,.05,.06);
 }
 for(const side of [-1,1]){
  for(const z of [-2.7,-.36,2.37,3.68]){
   const x=side*(4.33+.36*Math.sin(3*z));
   box(red,x,-1.62,z,.37,.49,.37);
   box('amber',x,-1.52,z,.39,.24,.39);
   box(ink,x,-1.34,z,.46,.084,.46);
  }
 }
 for(const z of [3.16,-.86,-6.1]){
  box(red,0,-.18,z-.01,7.02,.22,.054);
  box('white',0,-.061,z-.01,7.02,.04,.071);
 }
 for(let i=0;i<10;i++)box('amber',-3.13+i*.69,-.24,6.014,.23,.095,.03);
 function loop(x,y,z,r,mat,n=12){
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n;
   box(mat,x+Math.cos(a)*r,y+Math.sin(a)*r,z,.061,r*6.48/n,.068,a);
  }
 }
 for(const [name,mat,x] of paths){
  for(const z of [2.46,-1.87])loop(x,1.37,z,.48,mat);
  for(const z of [3.44,-.57]){
   for(const sign of [-1,1])box(mat,x+sign*.12,.02,z,.34,.026,.10,sign*.08);
   for(const sign of [-1,1])box(mat,x+sign*.23,.02,z+.15,.15,.03,.11);
  }
  for(const z of [4.5,.45,-4.4]){
   for(let i=-1;i<=1;i++)box(ink,x,.007,z+i*.51,2.18,.012,.028);
  }
 }
 for(const z of [4.58,.42,-4.5]){
  for(const sign of [-1,1]){
   box(red,sign*3.53,.04,z,.105,.15,2.45);
   for(const delta of [-.93,.93]){
    box(ink,sign*3.52,.24,z+delta,.145,.52,.14);
    box('white',sign*3.52,.55,z+delta,.164,.132,.17);
   }
  }
 }
 // Signal shrine and a pair of lantern towers.
 for(const sign of [-1,1]){
  const x=sign*1.36;
  box(red,x,1.01,-5.64,.22,2.38,.22);
  box(ink,x,.24,-5.64,.33,.48,.33);
  box('white',x,1.45,-5.64,.26,.098,.25);
  box(ink,sign*1.81,2.39,-5.64,.93,.19,.48,sign*.20);
  for(const [z,h] of [[-3.84,2.44],[1.26,1.07],[4.84,.28]]){
   const a=sign*4.83;
   box(ink,a,(h-2)*.5,z,1.27,h+2,1.27);
   for(const dx of [-.49,.49])box(red,a+dx,h+.46,z,.095,.92,1.08);
   box('amber',a,h+.44,z,.89,.74,.94);
   for(let j=-1;j<=1;j++)box(ink,a+j*.2,h+.43,z+.487,.044,.81,.05);
   for(let k=0;k<4;k++)box(k===1?red:ink,a,h+.87+k*.135,z,1.84-k*.38,.15,1.84-k*.38);
   box('white',a,h+1.48,z,.093,.25,.09);
   for(let j=0;j<4;j++)box(j===2?'amber':pool,a-sign*.5,-1.883,z+.98+j*.31,.48+j*.12,.028,.08);
  }
  for(let i=0;i<17;i++){
   const a=sign*(3.87+(i*7%11)*.23),z=-5.65+i*.66;
   box(pool,a,-1.88,z,.24+(i%3)*.225,.05,.087);
  }
 }
 box(red,0,1.74,-5.64,3.73,.13,.18);
 box(red,0,2.14,-5.64,3.72,.19,.28);
 box(ink,0,2.31,-5.64,3.2,.184,.47);
 box('white',0,1.96,-5.46,.36,.42,.13);
 for(let j=0;j<20;j++){
  const x=(j*13%19)*.36-3.35;
  box(pool,x,-1.86,j%2?2.24:-1.75,.28,.024,.077);
 }
});
p.hash=hash(p);
descriptor.version='0.3.0';
for(const [name,obj] of [['game.nexus',descriptor],['scene.json',scene]])
 writeFileSync(new URL('../build/'+name,import.meta.url),JSON.stringify(obj,null,name==='scene.json'?0:2)+'\n');
