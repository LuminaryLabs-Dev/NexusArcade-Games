// Compile the published native scene into a separate release candidate.
// node source/dispatch.mjs /path/to/published-v0.1.0/build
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
const scene=read('scene.json','b0bc3ed36d21dc540985b969160dce78f5845baa11cbc24e4a8bf925c71230fa');
const descriptor=read('game.nexus','9a742dd17e90935ca459fb6f929e65170032992b7379e8fe4df43840f7c8da61');
const p=scene.packet, node=name=>p.assembly.nodes.find(n=>n.name===name);
const previous=p.hash;
delete p.hash;
assert.equal(previous,hash(p));

const binding=name=>scene.bindings[node(name).id];
assert.equal(scene.settings.goal,6);
assert.equal(binding('Floor satchel 2').points,2);
Object.assign(binding('Floor satchel 2'),{points:3,movingPlatform:true,travel:[-2.4,0,0],travelSeconds:2.8,pauseSeconds:.68});
for(const [i,x,t] of [[1,-1.1,2.1],[2,1.1,2.7]])
 Object.assign(binding('Station divider '+i),{movingPlatform:true,travel:[x,0,0],travelSeconds:t,pauseSeconds:.95});
binding('View across sorting benches').fov=39;
const palette={deck:[.043,.124,.19],shadow:[.012,.023,.064],cart:[.04,1,.69],
 'material-e4c80097':[1,.38,.036],'material-74ec2f34':[.075,.25,.36],
 'material-ca6121ba':[1,.59,.09],'material-92ead26a':[.027,.062,.13],
 bright:[1,.63,.065],floor:[.99,.89,.67],rail:[.017,.56,.73],machine:[.84,.048,.046],bag:[1,.27,.04]};
for(const m of p.materials){
 const rgb=palette[m.id];
 m.pbr.baseColor=[...rgb,1];
 m.presentation.color=rgb;
}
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
// Red and blue straps distinguish the express parcel. Pips travel with freight.
for(let i=1;i<=3;i++){
 const n=node('Floor satchel '+i),[x,y,z]=n.transform.translation;
 decorate(n,box=>{
  const ink=i===2?'machine':'rail';
  box(ink,x,y+.172,z,.115,.016,.63);
  box(ink,x,y+.172,z,.58,.018,.097);
  box(ink,x,y,z+.314,.115,.34,.018);
  for(let j=0;j<binding(n.name).points;j++)
   box('shadow',x-.17+.17*j,y+.19,z+.16,.094,.02,.088);
 });
}
for(let i=1;i<=2;i++){
 const n=node('Station divider '+i),[x,y,z]=n.transform.translation;
 decorate(n,box=>{
  for(let j=-2;j<=2;j++){
   box('floor',x+j*.37,y,z+.106,.115,.49,.015,-.42);
   box('floor',x+j*.37+.1,y*2,z,.115,.018,.21);
  }
 });
}
// Keep painted guides and surrounding sorting bins off the collision deck.
decorate(node('Depot base'),box=>{
 for(const side of [-1,1]){
  for(let j=0;j<22;j++){
   const ink=['machine','floor','rail','floor'][j%4];
   box(ink,side*4.59,.012,(j-10.5)*.47,.15,.019,.45);
   box(ink,(j-10.5)*.405,.012,side*5.14,.39,.019,.14);
  }
  for(let j=0;j<7;j++){
   const z=(j-3)*1.47,x=side*5.47;
   box('deck',x,-.74,z,1.25,1.25,1.41);
   box('shadow',x,-.09,z,1.11,.07,1.3);
   for(let k=0;k<3;k++){
    box(['machine','bright','rail','floor'][(k+j)%4],x,-.04+.06*k,z+(k-1)*.26,.86,.11,.22);
   }
  }
 }
 for(const z of [2.05,-1.2]){
  for(const side of [-1,1]){
   box('rail',-2.4,.014,z+side*.39,3.41,.022,.046);
   box('bright',-2.41+side*1.34,.018,z,.058,.024,.74);
  }
  for(let k=-1;k<=1;k++)box('bright',-2.41+k*.22,.014,z+.62,.129,.022,.129);
 }
 for(const s of [-1,1])box('rail',1.92,.014,.16+s*.5,3.36,.02,.05);
 for(let i=0;i<6;i++)box('bright',-.75+i*.3,.02,-3.38,.185,.03,.125);
 for(let i=0;i<9;i++)box('rail',0,.012,3.26-i*.73,.055,.02,.31);
});
p.hash=hash(p);
descriptor.version='0.2.0';
for(const [name,obj] of [['game.nexus',descriptor],['scene.json',scene]])
 writeFileSync(new URL('../build/'+name,import.meta.url),JSON.stringify(obj,null,name==='scene.json'?0:2)+'\n');
