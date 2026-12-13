// Compile the published native scene into a separate release candidate.
// node source/encore.mjs /path/to/published-v0.1.0/build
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
const scene=read('scene.json','ff3eb0f31af288a2734793293e1804d5f2a72875ee8565ba9c8e42c3e5816edf');
const descriptor=read('game.nexus','299b89325eae9e901cc9e61e06ce5d2f9abfcf095da9da14e8d1d36307785d9b');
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
const palette={deck:[.038,.075,.137],floor:[.37,.028,.068],bronze:[1,.58,.07],ink:[.017,.024,.062],side:[.097,.32,.43],pads:[1,.85,.39],
 'material-95639354':[1,.66,.19],'material-f584d183':[.88,.4,.085],'material-c85e76f4':[.08,.06,.12],'material-a4b9a63d':[.012,.017,.054],'material-7efe3fc7':[1,.83,.39],'material-2ff1be97':[.87,.035,.066]};
for(const m of p.materials){
 const c=palette[m.id];m.pbr.baseColor=[...c,1];m.presentation.color=c;
 if(m.id==='pads')m.pbr.emissive=[.32,.18,.02];
}
function tint(n,id){
 n.materials=[id];p.objects.find(o=>o.id===n.id).material.descriptorId=id;
 const view=p.presentation.objects.find(o=>o.id===n.id);view.metadata.materialIds=[id];view.materialId=id;
}
tint(node('Brass cue trolley'),'bronze');
const mint=p.materials.find(m=>m.id==='material-95639354');
mint.pbr.baseColor=[.04,1,.78,1];mint.presentation.color=[.04,1,.78];
tint(node('Brass cue trolley'),mint.id);
binding('Gallery box view').fov=39;
const flat=node('Lifting scenery flat 2');
flat.transform.translation[1]=flat.worldMatrix[13]=p.objects.find(o=>o.id===flat.id).transform.position[1]=2.42;
Object.assign(scene.bindings[flat.id],{travel:[0,-1.84,0],travelSeconds:1.25,pauseSeconds:1.6});
Object.assign(binding('Lifting scenery flat 1'),{travelSeconds:1.15,pauseSeconds:1.04});
// Offset the two cues. Holding forward misses both.
for(const i of [1,2]){
 const n=node('Stage cue '+i);
 n.transform.translation[0]=n.worldMatrix[12]=p.objects.find(o=>o.id===n.id).transform.position[0]=i===1?-.78:.78;
}
for(const [i,z,t] of [[1,1.31,1.7],[2,-.84,2.75],[3,-2.95,1.96]]){
 const base=node('Stage cue 1'),n=structuredClone(base),x=i===2?3.99:1.94;
 n.id='spot-'+i;n.name='Spotlight '+i;
 n.transform.translation=[x,.3,z];n.worldMatrix.splice(12,3,x,.3,z);
 const o=structuredClone(p.objects.find(o=>o.id===base.id));o.id=n.id;o.transform.position=[x,.3,z];
 const v=structuredClone(p.presentation.objects.find(o=>o.id===base.id));v.id=v.transformId=n.id;
 p.objects.push(o);p.presentation.objects.push(v);p.assembly.nodes.push(n);
 scene.bindings[n.id]={...scene.bindings[base.id],movingPlatform:true,travel:[i===2?-2.05:2.05,0,0],travelSeconds:t,pauseSeconds:.55};
 tint(n,'pads');
}
scene.arcadeSession={format:'cue-relay/1',choices:['Fly crew','Spot crew'],target:160,
 lanes:[['Backstage',...Array.from({length:4},(_,i)=>node('Backstage cue '+(i+1)).id)],['Curtain',node('Stage cue 1').id,node('Stage cue 2').id],['Spotlight','spot-1','spot-2','spot-3']]};
decorate(node('Solid raised wooden stage'),box=>{
 for(const [i,z] of [[1,1.31],[2,-.84],[3,-2.95]]){
  box('side',2.97,.014,z,2.61,.025,.53);
  for(let j=0;j<9;j++)box('ink',1.94+j*.256,.031,z,.16,.019,.095);
  for(const x of [1.79,4.14])box('bronze',x,.03,z,.077,.038,.5);
 }
 for(const side of [-1,1]){
  box('bronze',side*1.07,.02,-.49,.033,.022,7.78);
  for(let j=0;j<16;j++)box('bronze',side*4.72,.68,-4.84+j*.64,.12,.06,.12);
  for(let j=0;j<8;j++){
   const z=j*1.35-4.75;
   box('ink',side*5.69,-.65,z,1.63,1.09,1.32);
   for(const dx of [5.27,5.97]){
    box('floor',side*dx,.024,z,.58,.28,.88);
    box('material-2ff1be97',side*dx,.24,z+.37,.58,.49,.14);
   }
  }
 }
 for(let j=-6;j<=6;j++){
  box('ink',j*.73,1,-5.46,.71,2.9,.38);
  box('floor',j*.73,1.25,-5.23,.58,2.36,.22);
  box('bronze',j*.73,2.24,-5.08,.17,.17,.08,Math.PI/4);
 }
 for(let j=-8;j<=8;j++)box('pads',j*.54,.36,5.19,.16,.16,.12);
 for(const [x,z] of [[-.78,.09],[.78,-2.34]])box('bronze',x,.025,z,.74,.029,.78);
});
p.hash=hash(p);
descriptor.version='0.2.0';
for(const [name,obj] of [['game.nexus',descriptor],['scene.json',scene]])
 writeFileSync(new URL('../build/'+name,import.meta.url),JSON.stringify(obj,null,name==='scene.json'?0:2)+'\n');
