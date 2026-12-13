// Compile the published native scene into a separate release candidate.
// node source/night-shift.mjs /path/to/published-v0.1.0/build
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
const scene=read('scene.json','244b88b9b85ff7e8aef48ece843152e7161e49f0c37cec44a65ee6ed084a7676');
const descriptor=read('game.nexus','1e1b7beeb1c7cdad3c1971164d2df89175330b6fb34cd1d8fa7ffd4f84b49cce');
const p=scene.packet, node=name=>p.assembly.nodes.find(n=>n.name===name);
const previous=p.hash;
delete p.hash;
assert.equal(previous,hash(p));

const nodes=p.assembly.nodes;
const bags=nodes.filter(n=>scene.bindings[n.id]?.collectible);
const hoods=nodes.filter(n=>n.name.startsWith('Opaque'));
const edges=nodes.filter(n=>n.name.startsWith('Scanner edge'));
assert.equal(bags.length,8);
assert.equal(hoods.length,16);
assert.equal(edges.length,16);
const values=bags.map(n=>scene.bindings[n.id].points);
assert.deepEqual(values,[3,3,3,4,5,7,3,4]);
scene.settings.goal=25;
scene.bindings[node('Fixed claim camera').id].fov=31;
// Center the claim desk around the camera target, retaining all lane spacing.
for(const n of nodes){
 if(scene.bindings[n.id]?.camera)continue;
 const z=n.transform.translation[2]-1.66;
 n.transform.translation[2]=n.worldMatrix[14]=z;
 p.objects.find(o=>o.id===n.id).transform.position[2]=z;
}
const palette={base:[.018,.042,.11],rubber:[.012,.022,.045],track:[.052,.11,.165],
 edge:[.27,.46,.55],normal:[.01,.83,.8],hood:[.033,.075,.16],spacer:[.10,.22,.34],
 priority:[1,.195,.047],fast:[1,.61,.034],marker:[.98,.9,.66]};
for(const m of p.materials){
 const rgb=palette[m.id];
 m.pbr.baseColor=[...rgb,1];
 m.presentation.color=rgb;
}

// Decorations share the parent mesh so ray picks and animation stay aligned.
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
  mesh.sourceVertices.push('bag-v'+(offset+i));
  mesh.sourceCorners.push('bag-c'+(offset+i));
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
const sides=[-1,1];
// Seven-segment inlays remain visible as the hood moves, including when a
// bag is completely covered. The original value stripes stay in the center.
function numeral(box,value,x,z,color){
 const segments={3:'abgcd',4:'fgbc',5:'afgcd',7:'abc'};
 const bars={a:[0,-.259],g:[0,0],d:[0,.259],
  b:[.152,-.13],c:[.152,.13],e:[-.152,.13],f:[-.152,-.13]};
 for(const key of segments[value]){
  const [dx,dz]=bars[key];
  box(color,x+dx,1.162,z+dz,dx ? .078 : .32,.032,dx ? .231 : .072);
 }
}
for(const [i,bag] of bags.entries()){
 const [x,y,z]=bag.transform.translation,[w,h,d]=bag.transform.scale;
 const color=bag.materials[0];
 // Give smaller cases earlier crossings, while the trunk offers a slower fallback.
 scene.bindings[bag.id].travelSeconds=[5.6,8.8,13.2,6.5,11.2,31,15.6,22][i];
 decorate(bag,box=>{
  box(color,x,y+.166,z,w-.09,.072,d-.08);
  for(const side of sides){
   box('rubber',x+side*w*.295,y+.175,z,.065,.088,d+.012);
   box('marker',x+side*w*.295,y+.225,z+.02,.095,.022,.115);
   box('rubber',x+side*w*.31,y-.085,z+.317,.107,.08,.043);
   box('rubber',x+side*.113,y+.054,z-.345,.042,.067,.118);
  }
  box('rubber',x,y+.055,z-.40,.267,.066,.045);
  box('marker',x-.03,y+.214,z-.07,.164,.018,.122);
 });
 for(const [side,sign] of sides.entries()){
  const hood=hoods[i*2+side],edge=edges[i*2+side];
  const [u,v]=hood.transform.translation,L=hood.transform.scale[0];
  const inner=u-sign*(L/2-.065);
  const motion={movingPlatform:true,travel:[sign*(i<3?-.78:i===5?-.62:-.29),0,0],
   travelSeconds:1.65+i*.19+side*.64,pauseSeconds:.42+side*.26};
  Object.assign(scene.bindings[hood.id],motion);
  scene.bindings[edge.id]={...scene.bindings[hood.id],collider:false};
  decorate(hood,box=>{
   box('spacer',u,1.077,z,L-.24,.07,.88);
   box('base',u,1.127,z,L-.38,.035,.757);
   box(color,inner,1.125,z,.095,.163,1.025);
   for(const q of sides)box('edge',u,1.146,z+q*.36,L-.43,.017,.025);
   numeral(box,values[i],inner+sign*.43,z,color);
   for(let j=0;j<values[i];j++)box(color,u+(j-(values[i]-1)/2)*.215,1.16,z,.125,.035,.325);
   for(let j=0;j<3;j++)box('spacer',u+sign*(L/2-.31-j*.117),1.158,z,.054,.027,.45);
  });
 }
}
decorate(node('Freight console'),box=>{
 box('base',0,-.84,0,32,.22,32);
 for(const side of sides){
  box('rubber',side*5.53,-.11,0,.58,.82,11.18);
  box('priority',side*5.53,.322,0,.105,.05,10.74);
  for(let i=0;i<8;i++){
   const z=bags[i].transform.translation[2];
   box('spacer',side*5.53,.383,z,.43,.082,.61);
   box(i<5?'normal':'fast',side*5.53,.447,z,.27,.049,.163);
  }
  for(let j=0;j<10;j++){
   const z=j*1.25-5.5;
   box('hood',side*7.9,-.32,z,2.94,.64,1.18);
   box('track',side*7.9,.025,z,2.65,.055,1);
   for(let k=0;k<5;k++)box('base',side*(7.4+k*.25),.072,z,.127,.06,.72);
  }
 }
});
p.hash=hash(p);
descriptor.version='0.2.0';
for(const [name,obj] of [['game.nexus',descriptor],['scene.json',scene]])
 writeFileSync(new URL('../build/'+name,import.meta.url),JSON.stringify(obj,null,name==='scene.json'?0:2)+'\n');
