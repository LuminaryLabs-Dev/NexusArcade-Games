// Compile the published native scene into a separate release candidate.
// node source/harbor.mjs /path/to/published-v0.2.0/build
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
const scene=read('scene.json','22f15faaacbfc719dbd301de225243bb404c55480506e32511ce362d12ce7fce');
const descriptor=read('game.nexus','f7d96af0aad0efe508e75b540ec7b3f2062e6353688eea3ef64fa84d525ad2e2');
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
const paint={floor:[.42,.27,.15],deep:[.01,.155,.22],iron:[.016,.036,.072],concrete:[.048,.11,.17],copper:[.04,1,.76],chalk:[1,.83,.18],safety:[1,.17,.068],'material-35443d5e':[.98,.32,.08],'material-467d179d':[.24,.55,.93]};
for(const m of p.materials)if(paint[m.id]){
 m.pbr.baseColor=[...paint[m.id],1];m.presentation.color=paint[m.id];
 if(['chalk','copper'].includes(m.id))m.pbr.emissive=paint[m.id].map(x=>x*.25);
}
binding('Longline survey view').fov=42;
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
const walk=(id,x,z,w,d,mat='concrete')=>add('West loading bank',id,x,-.21,z,mat,[w,.46,d]);
walk('breakwater-south',3.34,3.09,1.93,.79);
walk('breakwater-return',4.06,1.84,.78,2.88);
walk('breakwater-elbow',3.26,.61,2.31,.77);
walk('breakwater-channel',2.46,-.67,.73,2.72);
walk('breakwater-north',2.47,-2.07,.84,1.05);
walk('breakwater-neck',2.16,-2.94,1.48,.85);
for(const [id,x,z] of [['bond-east',4.06,.61],['bond-north',2.46,-1.68],['bond-south',-1.45,4.61]])
 add('Transfer seal',id,x,.28,z,'safety',null,{points:1});
scene.settings.goal=8;
for(const name of ['Transfer seal','Dispatch seal'])binding(name).points=4;
scene.arcadeSession={format:'dock-freight/1',target:210,lanes:[['Express'],['East pier','bond-east','bond-north'],['South','bond-south']],seals:[node('Transfer seal').id,node('Dispatch seal').id]};
decorate(node('Basalt canal floor with tide green water'),box=>{
 const light=(x,y,z)=>{box('iron',x,y,z,.14,1.36,.14);box('chalk',x,y+.74,z,.24,.22,.24);box('safety',x,y+.91,z,.28,.10,.28)};
 // Crane on the unused west quay, trussed boom and twin hoist lines.
 box('concrete',-4,-.79,-2.45,3.12,2.38,6.29);
 for(const x of [-4.92,-3.72]){
  for(const z of [-3.99,-2.51])box('safety',x,1.73,z,.2,2.75,.2);
  for(let i=0;i<4;i++)box('chalk',x,.68+i*.65,-2.5,.21,.19,.22);
 }
 box('iron',-4.32,3.1,-3.25,1.7,.27,1.9);
 for(const z of [-3.71,-2.89]){
  for(const y of [3.46,4.08])box('safety',-3.9,y,z,5.14,.15,.15);
  for(let j=0;j<8;j++)box('safety',-6.1+j*.62,3.76,z,.105,.87,.11,j%2?.77:-.77);
 }
 box('concrete',-5.93,3.11,-3.3,1.04,.7,1.19);
 for(const z of [-3.65,-2.95])box('iron',-1.67,2.56,z,.05,1.75,.05);
 box('chalk',-1.67,1.72,-3.3,.21,.24,1.08);
 function crate(x,y,z,mat){
  box(mat,x,y,z,1.15,.62,.78);
  for(let i=0;i<6;i++)box('iron',x-.48+i*.19,y,z+.395,.04,.53,.03);
  for(const dx of [-.43,.43])box('iron',x+dx,y+.315,z,.058,.055,.83);
 }
 crate(-1.67,1.27,-3.3,'safety');
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)crate(-4.8+j*1.31,.72,-1.8+i*.97,['material-467d179d','floor','safety'][(i+j)%3]);
 crate(-4.8,1.36,-.83,'chalk');
 for(let i=0;i<5;i++){
  box(i%2?'chalk':'iron',3.31,.033,2.84+i*.126,.07,.018,.112);
  box('chalk',2.46,.034,.32-i*.35,.09,.018,.13);
  box('chalk',4.06,.034,2.81-i*.35,.09,.018,.13);
 }
 for(const [x,z] of [[4.54,3.48],[4.54,.28],[2.98,-2.33],[-4.81,4.23],[1.96,-5.7],[-.18,-5.7]])light(x,.27,z);
 for(let i=0;i<21;i++)box('iron',-3.55+i*.22,.007,4.61,.018,.01,.74);
 for(let i=0;i<18;i++)box('deep',-1.83+i*.34,-2.06,-5.9+(i*17%13)*.74,.77,.06,.085);
 box('concrete',4.47,-.33,-4.48,1.93,3.55,2.69);
 for(const x of [3.68,4.03,4.38,4.73,5.08])for(let i=0;i<3;i++)box('chalk',x,.13+i*.47,-3.125,.16,.22,.06);
 box('iron',4.47,1.52,-4.48,2.13,.21,2.83);
 for(let j=0;j<4;j++)box(j%2?'chalk':'safety',4.7,1.82+.4*j,-4.9,.55,.4,.55);
 light(4.7,3.74,-4.9);
});
p.hash=hash(p);
descriptor.version='0.3.0';
for(const [name,obj] of [['game.nexus',descriptor],['scene.json',scene]])
 writeFileSync(new URL('../build/'+name,import.meta.url),JSON.stringify(obj,null,name==='scene.json'?0:2)+'\n');
