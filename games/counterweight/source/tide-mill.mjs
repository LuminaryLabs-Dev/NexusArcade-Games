// Compile the published native scene into a separate release candidate.
// node source/tide-mill.mjs /path/to/published-v0.1.0/build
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
const scene=read('scene.json','2ca09217e49aa82f8a9672141578cf6ed68bfed3259e4f8fab93d3a628f3848b');
const descriptor=read('game.nexus','1d1d8d090dd25080ca08cb2e3662a5704289fabcf5c2190e28848197831427d8');
const p=scene.packet, node=name=>p.assembly.nodes.find(n=>n.name===name);
const previous=p.hash;
delete p.hash;
assert.equal(previous,hash(p));
for(const [i,dx,t,hold] of [[1,1.55,2.5,1.6],[2,-.78,1.8,1.2]]){
 const b=scene.bindings[node('Inspection stamp '+i).id];
 assert(b.collectible&&!b.collider);
 Object.assign(b,{movingPlatform:true,travel:[dx,0,0],travelSeconds:t,pauseSeconds:hold});
}
// The browser derives rolling axes from spawn minus camera in the XZ plane.
const camera=node('Diagonal shaft camera');
const startX=node('Maintenance puck').transform.translation[0];
camera.transform.translation[0]=camera.worldMatrix[12]=startX;
p.objects.find(o=>o.id===camera.id).transform.position[0]=startX;
const copper='material-872c2c7e';
const palette={floor:[.035,.14,.18],pad:[.015,.68,.65],play:[1,.97,.75],
 staff:[1,.51,.035],clear:[.23,.94,.46],frame:[.007,.036,.07],iron:[.015,.056,.086],
 'material-0f27ef65':[.18,.28,.32],[copper]:[.64,.132,.04]};
for(const m of p.materials){
 const rgb=palette[m.id];
 m.pbr.baseColor=[...rgb,1];
 m.presentation.color=rgb;
}
// Bake scenery into one noncolliding mesh grouped by material. Keep the
// original geometry and collision bounds of every walkable surface.
const shaft=node('Black flooded shaft');
assert(!scene.bindings[shaft.id]?.collider);
assert.equal(p.assembly.nodes.filter(n=>n.meshId===shaft.meshId).length,1);
const mesh=p.meshes.find(m=>m.id===shaft.meshId),cube=structuredClone(mesh);
const {translation,scale}=shaft.transform;
const batches=new Map([['frame',[...mesh.indices]]]);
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
  mesh.sourceVertices.push('mill-v'+(offset+i));
  mesh.sourceCorners.push('mill-c'+(offset+i));
 }
 mesh.uvs.push(...cube.uvs);
 mesh.colors.push(...cube.colors);
 batches.get(mat).push(...cube.indices.map(n=>n+offset));
}
box('frame',0,-2.12,0,55,.22,55);
for(let i=0;i<110;i++){
 const x=(i*73%137-68)/6,z=(i*37%131-65)/6;
 box(i%6?'floor':'pad',x,-1.844,z,.22+.15*(i%6),.012,.036);
}
for(const side of [-1,1]){
 const x=side*5.55;
 box('iron',x,-.86,-2,2,2,14);
 box('floor',x,.18,-2,2.12,.18,14);
 for(let i=0;i<8;i++){
  const z=4-i*1.75;
  box('iron',x,.38,z,1.65,.28,1.46);
  box(copper,x,.55,z,1.36,.07,1.13);
  box('staff',x-side*.94,.31,z,.09,.065,.63);
 }
 for(let i=0;i<3;i++){
  const u=side*(3.64+i*.24);
  box(i===1?copper:'floor',u,-.57,-1,.19,.19,14);
  for(let z=-7;z<=6;z+=2)box('iron',u,-.57,z,.24,.24,.18);
 }
 // Flywheels and alternating teeth
 const z=side<0?-3.55:1.56;
 box('iron',x,1.01,z,1.22,2,.45);
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12;
  for(const [r,w,h,mat] of [[1.24,.14,.35,copper],[1.06,.09,.29,'staff']])
   box(mat,x+r*Math.cos(a),1.72+r*Math.sin(a),z+.32,w,h,.32,a);
  if(i%2===0)box('iron',x+1.4*Math.cos(a),1.72+1.4*Math.sin(a),z+.32,.3,.22,.29,a);
  if(i%4===0)box('floor',x+.6*Math.cos(a),1.72+.6*Math.sin(a),z+.32,1,.17,.21,a);
 }
 box(copper,x,1.72,z+.43,.52,.52,.42,Math.PI/4);
 box('staff',x,1.72,z+.67,.24,.24,.12);
}
for(let i=-7;i<=7;i++){
 const y=(i*i%7)*.48;
 box('iron',i*1.6,y-2,-8.4,1.54,5,1.86);
 box('floor',i*1.6,y+.54,-8.4,1.58,.12,1.94);
 for(let k=-1;k<=1;k++)box((i+k)%3?'staff':'pad',i*1.6+k*.34,y-.01,-7.45,.15,.43,.05);
}
for(const name of ['Low dock','Maintenance gallery','Upper dispatch']){
 const {translation:[x,y,z],scale:[w,h,d]}=node(name).transform;
 const top=y+h/2;
 for(const sign of [-1,1]){
  box('iron',x+sign*(w/2-.22),y-1.47,z,.38,2.8,d*.65);
  box('staff',x+sign*(w/2-.09),top+.009,z,.047,.016,d-.15);
  box(copper,x,y+.1,z+sign*d/2,w,.22,.04);
  box('iron',x,y-.17,z+sign*d/2,w,.15,.06);
 }
 for(let k=.32;k<d-.12;k+=.32)box('iron',x,top+.003,z-d/2+k,w-.34,.006,.022);
 for(let k=.2;k<w;k+=.32)box('staff',x-w/2+k,y+.1,z+d/2+.027,.062,.062,.02,Math.PI/4);
}
for(const [x,y,z] of [[-1.85,0,1.79],[1.64,1.28,-1.55]]){
 for(const side of [-1,1]){
  for(let j=0;j<=8;j++)box(j%8?'floor':'staff',x+side*.95,y+.055+j*.16,z+.137,.145,.056,.04);
  box('pad',x+side*.95,y+1.94,z,.105,.24,.11);
 }
}
for(const [x,y,z,dx] of [[-1.85,1.28,.5,1.55],[1.64,2.59,-3.55,-.78]]){
 for(let k=0;k<7;k++)box('staff',x+k*dx/6,y+.016,z,.075,.021,.075);
}
for(let i=0;i<3;i++)box('pad',1.64,2.606,-4.02-i*.138,.44+i*.12,.024,.055);
mesh.indices=[];mesh.groups=[];shaft.materials=[];
for(const [id,indices] of batches){
 mesh.groups.push({start:mesh.indices.length,count:indices.length,material:shaft.materials.length});
 shaft.materials.push(id);
 mesh.indices.push(...indices);
}
p.presentation.objects.find(o=>o.id===shaft.id).metadata.materialIds=shaft.materials;
p.hash=hash(p);
descriptor.version='0.2.0';
for(const [name,obj] of [['game.nexus',descriptor],['scene.json',scene]])
 writeFileSync(new URL('../build/'+name,import.meta.url),JSON.stringify(obj,null,name==='scene.json'?0:2)+'\n');
