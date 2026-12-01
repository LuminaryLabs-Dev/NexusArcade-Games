import {writeFileSync} from 'node:fs';
import {route} from './stage/world.mjs';
import {bakeRoads} from './stage/road-mesh.mjs';
const r=route('06-review'),meshes=[0,1].flatMap(i=>bakeRoads(r,i).map(m=>({...m,sector:i})));
const sample=meshes.find(m=>m.id==='x:0:2:1'&&m.kind==='deck')??meshes.find(m=>m.style==='connector'&&m.kind==='deck');
const get=(k)=>sample.positions.slice(k*3,k*3+3);
const tris=[];
for(let i=0;i<sample.positions.length/3;i+=3){const [a,b,c]=[get(i),get(i+1),get(i+2)];const u=b.map((v,j)=>v-a[j]),w=c.map((v,j)=>v-a[j]);if(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-5)tris.push(a,b,c);if(tris.length>=36)break;}
writeFileSync('review/connector-authoring.json',JSON.stringify({vertices:tris.map((position,i)=>({id:'p'+i,position})),faces:Array.from({length:tris.length/3},(_,i)=>({id:'f'+i,vertices:['p'+i*3,'p'+(i*3+1),'p'+(i*3+2)]}))}));
writeFileSync('review/road-authoring.json',JSON.stringify({seed:r.seed,fingerprint:r.fingerprint,axes:'Blender x,-z,y',sectors:[0,1],sectorLength:156,meshes}));
