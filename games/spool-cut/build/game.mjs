import {eyelets,clasp,fresh,step,cable,tickMS} from './model.mjs';
const el=id=>document.getElementById(id),scene=el('scene'),marks=el('marks');
const make=(tag,attrs)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);marks.append(e);return e;};
const rings=eyelets.map(([cx,cy])=>make('circle',{cx,cy,r:3.2,fill:'#34252b',stroke:'#f2b981','stroke-width':'.85'}));
const [cx,cy]=clasp;
make('rect',{x:cx-4,y:cy-6,width:8,height:12,rx:1,fill:'#30483c',stroke:'#a0ddb5','stroke-width':'.6'});
make('path',{d:'M92 28H98M92 36H98',stroke:'#a0ddb5','stroke-width':'.55'});
let state=fresh(),armed=false,cut=false,previous=null,carry=0;
const held=new Set(),pointers=new Map(),dirs={arrowup:-1,w:-1,arrowdown:1,s:1};
const label={break:'The thread snapped. Feed sooner on the turn.',miss:'You missed the eyelet. Steer into the brass ring.',slack:'The eyelet slipped. Release Feed sooner.',overpull:'The stitch pulled free. Feed a little more.',early:'Cut only at the green clasp after both stitches.',uncut:'The shuttle passed the clasp without cutting.','cut-slack':'The seam was slack at the clasp. Release Feed earlier.'};
function draw(){
 const {phase,strain,x,y,last,tick,anchors,feed}=state;
 Object.assign(scene.dataset,{phase,last,tick,stitches:anchors.length,feed,x,y});
 el('shuttle').setAttribute('transform',`translate(${x} ${y})`);
 const pts=cable(state),path=pts.slice(0,-1).map((p,i)=>(i?'L':'M')+p.join(' ')).join(' ');
 const [a,b]=pts.at(-2),droop=Math.min(13,Math.max(0,-strain*1.6));
 el('thread').setAttribute('d',path+` Q${(a+x)/2} ${(b+y)/2+droop} ${x} ${y}`);
 const tension=strain<.25?'Slack':strain<=4.9?'Snug':strain<=5.8?'Pulling':'Snapped';
 el('thread').setAttribute('stroke',tension==='Snug'?'#fbe0a9':tension==='Slack'?'#c2a09b':'#ff776f');
 el('thread').setAttribute('stroke-dasharray',last==='break'?'3 1.5':'none');
 el('meter').value=strain;el('tension').textContent=tension;
 rings.forEach((r,i)=>r.setAttribute('fill',anchors.includes(i)?'#eec688':'#34252b'));
 const next=eyelets[anchors.length]?.[0]??cx;
 const hint=next-x<7&&x<next+4&&anchors.length===2?'At the clasp: cut when snug.':tension==='Pulling'?'Feed now to ease the pull.':tension==='Slack'?'Let go of Feed to take up the slack.':'Keep the thread snug at the next guide.';
 el('status').textContent=phase==='won'?'Seam complete. Both stitches held. Restart to run it again.':phase==='lost'?label[last]:phase==='ready'?'Line up with the first brass eyelet. Cut only at the green clasp.':`${anchors.length}/2 stitched. ${hint}`;
 el('start').disabled=armed||phase!=='ready';el('cut').disabled=!armed&&phase!=='running';
}
function start(){if(state.phase==='ready'&&!armed){armed=true;carry=0;draw();}}
function reset(){state=fresh();armed=cut=false;carry=0;held.clear();pointers.clear();draw();}
const snip=()=>{if(armed||state.phase==='running')cut=true;};
el('start').onclick=start;el('cut').onclick=snip;el('restart').onclick=reset;
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k in dirs||[' ','x','r','enter'].includes(k)){e.preventDefault();if(k in dirs||k===' ')held.add(k);else if(!e.repeat){if(k==='x')snip();if(k==='r')reset();if(k==='enter')start();}}});
addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
addEventListener('blur',()=>{held.clear();pointers.clear();});
for(const [id,dy,feed] of [['up',-1,false],['upfeed',-1,true],['down',1,false],['downfeed',1,true],['feed',0,true]]){
 const b=el(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{dy,feed});};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>pointers.delete(e.pointerId);
}
function frame(now){
 if(previous===null)previous=now;const dt=Math.min(220,now-previous);previous=now;
 if(armed||state.phase==='running')carry+=dt;
 while(carry>=tickMS&&(armed||state.phase==='running')){
 carry-=tickMS;const touch=[...pointers.values()];const dy=[...held].reduce((n,k)=>n+(dirs[k]??0),0)+touch.reduce((n,p)=>n+p.dy,0);
 state=step(state,{start:armed,dy,feed:held.has(' ')||touch.some(p=>p.feed),cut});armed=cut=false;draw();
 }requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
