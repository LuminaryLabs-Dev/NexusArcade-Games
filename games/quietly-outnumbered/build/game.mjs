import {map,fresh,headings,step} from './model.mjs';
const get=id=>document.getElementById(id),scene=get('scene');
const make=(parent,tag,attributes)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attributes))e.setAttribute(k,v);parent.append(e);return e};
const colors=['#e2a756','#79dff4'];
const cones=colors.map(fill=>make(get('cones'),'path',{fill,'fill-opacity':'.30',stroke:fill,'stroke-width':'.22'}));
for(const [x,y,z,w] of map.walls)make(get('props'),'rect',{x,y,width:z-x,height:w-y,rx:.55,fill:'#424262',stroke:'#aaa2be','stroke-width':'.42'});
const [x,y]=map.exit;make(get('props'),'rect',{x:x-2.8,y:y-2.8,width:5.6,height:5.6,rx:1,fill:'#72f5b0'});
const eyeMarks=map.eyes.map(([cx,cy],i)=>make(get('eyes'),'circle',{cx,cy,r:1.65,fill:colors[i],class:'eye'}));
function ray(eye,a){
 const c=Math.cos(a),s=Math.sin(a),pt=d=>[eye[0]+c*d,eye[1]+s*d];let n=47;
 for(const [v,p,m] of [[c,eye[0],map.width],[s,eye[1],map.height]])if(v)n=Math.min(n,(v>0?m-p:-p)/v);
 let lo=n;
 for(const w of map.walls){let near=0,far=lo;for(const [i,d] of [[0,c],[1,s]]){if(Math.abs(d)<1e-12){if(eye[i]<w[i]||eye[i]>w[i+2])far=-1;}else{const x=(w[i]-eye[i])/d,y=(w[i+2]-eye[i])/d;near=Math.max(near,Math.min(x,y));far=Math.min(far,Math.max(x,y));}}if(near<=far)lo=near;}
 return pt(lo);
}
let state=fresh(),armed=false,pending=false,prev=null,carry=0;
const held=new Set(),touch=new Map(),keyboard={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1]};
function draw(){
 const {x,y,tick,phase,seen,lure,charge,overlap,last}=state;
 Object.assign(scene.dataset,{tick,phase,lure,charge,overlap,last,seen:seen.filter(Boolean).length});
 const headingsNow=headings(state);
 map.eyes.forEach((eye,i)=>{const center=headingsNow[i],samples=Array.from({length:89},(_,j)=>center-.55+1.1*j/88);
 for(const [x,y,z,w] of map.walls)for(const p of [[x,y],[z,y],[z,w],[x,w]]){
 const r=Math.atan2(p[1]-eye[1],p[0]-eye[0])-center,d=Math.atan2(Math.sin(r),Math.cos(r));
 for(const offset of [-1e-5,1e-5])if(Math.abs(d+offset)<.55)samples.push(center+d+offset);}
 const pts=samples.sort((a,b)=>a-b).map(a=>ray(eye,a));cones[i].setAttribute('d','M'+eye.join(',')+'L'+pts.map(p=>p.map(n=>n.toFixed(3)).join(',')).join('L')+'Z');
 eyeMarks[i].setAttribute('r',seen[i]?2.1:1.65);});
 get('player').setAttribute('cx',x);get('player').setAttribute('cy',y);get('player').setAttribute('fill',overlap?'#ff8292':'#fff1b6');
 get('status').textContent=phase==='ready'?'Slip between the toy shelves. Save the lure for the crossing between the lights.':phase==='won'?'Made it out. Restart to try another route.':phase==='lost'?(last==='spotted'?'Both toys saw you. Restart and use the lure at the crossing.':'The toys locked up for the night. Restart to try again.'):overlap?'Both toys see you! Break the overlap.':lure?'The blue toy turned away. Move now.':seen.some(Boolean)?'One toy sees you. Still safe.':'Out of sight. Find a line to the green door.';
 get('start').disabled=armed||phase!=='ready';get('lure').disabled=!charge||(!armed&&phase!=='running');get('lure').textContent=charge?'Wind lure':'Lure used';
}
function start(){if(state.phase==='ready'&&!armed){armed=true;carry=0;draw();}}
function reset(){state=fresh();armed=pending=false;held.clear();touch.clear();carry=0;draw();}
function useLure(){if((armed||state.phase==='running')&&state.charge)pending=true;}
get('start').onclick=start;get('restart').onclick=reset;get('lure').onclick=useLure;get('lure').onpointerdown=e=>{if(e.pointerType==='touch')useLure();};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k in keyboard||['enter',' ','r'].includes(k)){e.preventDefault();if(k in keyboard)held.add(k);else if(!e.repeat){if(k==='enter')start();if(k===' ')useLure();if(k==='r')reset();}}});
addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
addEventListener('blur',()=>{held.clear();touch.clear();});
for(const [id,arrow,dx,dy] of [['nw','↖',-1,-1],['n','↑',0,-1],['ne','↗',1,-1],['w','←',-1,0],['stop','•',0,0],['e','→',1,0],['sw','↙',-1,1],['s','↓',0,1],['se','↘',1,1]]){
 const b=document.createElement('button');b.id='move-'+id;b.setAttribute('aria-label',({nw:'Up left',ne:'Up right',sw:'Down left',se:'Down right',n:'Up',s:'Down',w:'Left',e:'Right',stop:'Stop'})[id]);get('pad').append(b);
 const icon=make(b,'svg',{viewBox:'0 0 20 20',width:'20',height:'20','aria-hidden':'true'});icon.style.cssText='width:20px;margin:auto;background:none;border:0;transform:rotate('+({nw:-45,n:0,ne:45,w:-90,e:90,sw:-135,s:180,se:135,stop:0})[id]+'deg)';
 if(id==='stop')make(icon,'circle',{cx:10,cy:10,r:2,fill:'currentColor'});else make(icon,'path',{d:'M10 16V4M5.8 8.2L10 4l4.2 4.2',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round'});
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);touch.set(e.pointerId,[dx,dy]);};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>touch.delete(e.pointerId);
}
function frame(now){
 if(prev===null)prev=now;const dt=Math.min(200,now-prev);prev=now;
 if(armed||state.phase==='running'){carry+=dt;
 while(carry>=100&&(armed||state.phase==='running')){
 carry-=100;const dirs=[...Array.from(held,k=>keyboard[k]),...touch.values()];
 const [dx,dy]=dirs.reduce(([x,y],[i,j])=>[x+i,y+j],[0,0]);
 state=step(state,{start:armed,dx,dy,lure:pending});armed=pending=false;draw();
 }}
 requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
