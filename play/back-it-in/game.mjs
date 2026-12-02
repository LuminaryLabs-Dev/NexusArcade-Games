import {fresh,step,axle,cart,trailer} from './model.mjs';
const e=id=>document.getElementById(id), tickMS=235;
const pad={fleft:[1,-1],fcent:[1,0],fright:[1,1],rleft:[-1,-1],rcent:[-1,0],rright:[-1,1],brake:[0,0,true]};
const guideRoute=['fright','rcent','rleft','rcent','rright','rright','rcent'];
let s=fresh(),armed=false,guide=true,prev=null,carry=0,pendingBrake=false;
const keys=new Set(),touch=new Map();
const routeFrames=[fresh()];
for(const id of guideRoute)for(let i=0;i<4;i++){const [axis,turn]=pad[id];routeFrames.push(step(routeFrames.at(-1),{start:true,axis,turn}));}
e('ghost').setAttribute('d','M'+routeFrames.map(q=>axle(q).join(' ')).join('L'));
function draw(){
 const [rx,ry]=axle(s);Object.assign(e('scene').dataset,{phase:s.phase,tick:s.tick,last:s.last,armed});
 for(const [k,v] of Object.entries({x1:s.x,y1:s.y,x2:rx,y2:ry}))e('hitch').setAttribute(k,v);
 e('cart').setAttribute('points',cart(s).map(p=>p.join(',')).join(' '));e('trailer').setAttribute('points',trailer(s).map(p=>p.join(',')).join(' '));
 e('nose').setAttribute('transform',`translate(${s.x} ${s.y}) rotate(${s.t*180/Math.PI})`);
 e('ghost').setAttribute('visibility',guide?'visible':'hidden');e('guide').setAttribute('aria-pressed',String(guide));e('guide').textContent=guide?'Guide on':'Guide off';
 const hint=s.tick>=28?'Brake when the whole trailer is in the bay.':`${e(guideRoute[Math.floor(s.tick/4)]).textContent} · step ${(s.tick%4)+1} of 4`;
 const end={parked:'Parked! The whole trailer is in the bay, straight and stopped.',rail:'Too wide. The trailer clipped a rail.',jackknife:'The hitch folded. Pull forward to straighten it next time.',timeout:'Out of time. Restart and try a shorter approach.'};
 e('status').textContent=end[s.last]??(!armed&&s.phase==='ready'?'Start, then pull forward to angle the hitch.':guide?hint:'Watch the trailer angle and ease it into the bay.');
 e('start').disabled=armed||s.phase!=='ready';for(const name of Object.keys(pad))e(name).disabled=!(armed||s.phase==='running');
}
function start(){if(s.phase==='ready'&&!armed){armed=true;carry=0;draw();}}
function reset(){s=fresh();armed=pendingBrake=false;keys.clear();touch.clear();carry=0;draw();}
e('start').onclick=start;e('restart').onclick=reset;e('guide').onclick=()=>{guide=!guide;draw();};
const binds={arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right',' ':'brake'};
addEventListener('keydown',ev=>{const k=ev.key.toLowerCase();if(!binds[k]&&!['r','enter'].includes(k))return;ev.preventDefault();if(binds[k]){keys.add(binds[k]);if(k===' '&&!ev.repeat)pendingBrake=true;}else if(!ev.repeat){if(k==='r')reset();else start();}});
addEventListener('keyup',ev=>keys.delete(binds[ev.key.toLowerCase()]));addEventListener('blur',()=>{keys.clear();touch.clear();});
for(const [id,vals] of Object.entries(pad)){
 const n=e(id);n.onpointerdown=ev=>{n.setPointerCapture(ev.pointerId);touch.set(ev.pointerId,vals);if(id==='brake')pendingBrake=true;};
 n.onpointerup=n.onpointercancel=n.onlostpointercapture=ev=>{touch.delete(ev.pointerId);};
}
function frame(now){if(prev===null)prev=now;const dt=Math.min(240,now-prev);prev=now;
 const inputs=()=>{const vals=[...touch.values()];return{axis:Number(keys.has('up'))-Number(keys.has('down'))+vals.reduce((n,a)=>n+a[0],0),turn:Number(keys.has('right'))-Number(keys.has('left'))+vals.reduce((n,a)=>n+a[1],0),brake:pendingBrake||keys.has('brake')||vals.some(a=>a[2])};};
 const live=()=>armed||s.phase==='running';
 let data=inputs();
 // Instruction mode waits for input between control blocks; steering still advances actual physics.
 const advance=()=>live()&&(!guide||data.axis!==0||data.brake);
 if(advance())carry+=dt;else carry=0;
 while(carry>=tickMS&&advance()){carry-=tickMS;s=step(s,{...data,start:armed});armed=false;pendingBrake=false;data=inputs();draw();}
 requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
