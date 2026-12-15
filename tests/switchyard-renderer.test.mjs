import test from 'node:test';
import assert from 'node:assert/strict';
import {YardView} from '../games/switchyard/source/src/renderer.mjs';
import {Mesh,View} from '../games/switchyard/source/src/geometry.mjs';
import {STATIONS} from '../games/switchyard/source/src/constants.mjs';
import {fixture} from '../games/switchyard/source/src/checks.mjs';

function yard(width,height,cabinet=false){
 const {sim}=fixture();sim.startStandardRun();
 const names=new Map();
 const view={upload(){},draw(){},label(mesh,id,value,x,y,z,w,h){names.set(id,{value,x,y,z,w,h})}};
 const canvas={width,height,getBoundingClientRect:()=>({width,height,left:0,top:0})};
 const yard=Object.assign(Object.create(YardView.prototype),{view,sim,canvas,mesh:new Mesh(),targets:[],anchors:{},facing:0,cabinet});
 return {yard,names};
}
test('All four signs retain their destination and symbol within the modeled platform',()=>{
 const {yard:y,names}=yard(1280,720);y.render();
 assert.equal(Object.keys(STATIONS).length,4);
 for(const [i,d] of Object.values(STATIONS).entries()){
  const sign=y.anchors[d.id],line=names.get('st'+i);
  assert.equal(line.value,d.symbol+' '+d.label);
  assert.deepEqual([sign.x,sign.y,sign.z],[line.x,line.y,line.z]);
  assert(line.w<sign.w*2/y.lens[0]&&line.h<sign.h*2/y.lens[1]);
  const ctx={clearRect(){},measureText:s=>({width:80*s.length}),save(){},translate(){},scale(){},fillText(s){assert.equal(s,line.value)},restore(){}};
  let size;
  View.prototype.label.call({labels:new Map(),next:0,ctx,gl:{texSubImage2D(){}}},
   {plane(x,y,z,w,h){size=[w,h]}},d.id,line.value,line.x,line.y,line.z,line.w,line.h,'white');
  assert(size[0]>0&&size[1]>0&&size[0]<=line.w&&size[1]<=line.h);
 }
 assert([...names.values()].some(v=>v.value.includes('MAGENTA')));
});
test('World signs move with the camera and lever input follows projected centers',()=>{
 for(const [w,h,pad] of [[1280,720,false],[844,390,false],[960,540,true]]){
  const {yard:y}=yard(w,h,pad);let prev;
  for(let i=0;i<3;i++){
   y.render();
   const board=y.anchors.timetable;
   if(prev)assert.notEqual(board.u,prev.u);
   prev=board;
   for(const k of [...Object.keys(STATIONS),'timetable','desk-bridge','desk-sw-b']){
    const a=y.anchors[k];
    assert(a.u>=a.w/2&&a.u<=1-a.w/2&&a.v>=a.h/2&&a.v<=1-a.h/2,k);
    if(k.startsWith('desk-'))assert.equal(y.pick(a.u*w,a.v*h).id,k);
   }
   y.turn();
  }
 }
});
