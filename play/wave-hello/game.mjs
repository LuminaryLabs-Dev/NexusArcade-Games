import {count,stations,maxTicks,spacing,fresh,step} from './model.mjs';
const e=id=>document.getElementById(id),tickMS=125,baseline=34,x=i=>4+98*i/(count-1),y=n=>baseline-n*3.7;
const add=(p,t,a)=>{const h=document.createElementNS('http://www.w3.org/2000/svg',t);for(const [k,v] of Object.entries(a))h.setAttribute(k,v);p.append(h);return h;};
const marks=stations.map(({node,sign,threshold},i)=>{
 const root=e('stations'),px=x(node),trip=y(sign*threshold),color=i?'#99dace':'#f1d590';
 add(root,'path',{d:`M${px-5} ${trip}h10M${px+5} ${trip}v${-6*sign}`,stroke:color,'stroke-width':'.6',fill:'none'});
 add(root,'text',{x:px,y:sign===1?15:57,'text-anchor':'middle','font-size':3.4,fill:color}).textContent=i?'LOW BELL':'HIGH BELL';
 const bell=add(root,'circle',{cx:px,cy:trip,r:1.5,stroke:color,'stroke-width':'.45',fill:'#18393e'});
 const float=add(root,'path',{d:'M-2.7 0h5.4l-1.2 1.8h-3z',fill:color,stroke:'#173034','stroke-width':'.32'});
 return{float,bell,px,color};
});
let s=fresh(),pending=0,carry=0,prev=null;
function draw(){
 const ready=s.phase==='ready',run=s.phase==='running';
 Object.assign(e('scene').dataset,{phase:s.phase,tick:s.tick,shots:s.shots,last:s.last,chimes:s.chimes.map(Number).join(',')});
 const path='M'+s.y.map((v,i)=>x(i).toFixed(3)+' '+y(v).toFixed(3)).join('L');
 e('surface').setAttribute('d',path);e('water').setAttribute('d',path+'L102 62H4Z');
 marks.forEach(({float,bell,px,color},i)=>{float.setAttribute('transform',`translate(${px} ${y(s.y[stations[i].node])})`);bell.setAttribute('fill',s.chimes[i]?color:'#18393e');bell.setAttribute('r',s.chimes[i]?'2.3':'1.5');});
 const unavailable=(!ready&&!run)||s.shots>=2||s.tick-s.lastShot<spacing||pending!==0;
 e('crest').disabled=e('trough').disabled=unavailable;
 const bells=s.chimes.filter(Boolean).length;
 e('readout').textContent=`${bells}/2 bells · ${2-s.shots} pulses left`+(run?` · ${((maxTicks-s.tick)*tickMS/1000).toFixed(1)}s`:'');
 e('status').textContent=({bells:'Both bells rang. Restart to try another timing.',spill:'The waves stacked and the floats spilled. Opposite waves are gentler.',timeout:'The water settled before both bells rang. Try changing when you send the second pulse.'})[s.last]??(ready?'Send a crest to lift the first float.':s.chimes[0]&&s.shots===1?'High bell rang. Send the trough now.':s.shots===2?'Watch the remaining wave travel to the bells.':'Watch the first pulse move down the channel.');
}
function pulse(impulse){if(!e('crest').disabled){pending=impulse;if(s.phase==='ready')carry=0;draw();}}
function reset(){s=fresh();pending=carry=0;draw();}
e('crest').onclick=()=>pulse(1);e('trough').onclick=()=>pulse(-1);e('restart').onclick=reset;
addEventListener('keydown',ev=>{const k=ev.key.toLowerCase();if(!['arrowup','arrowdown','r'].includes(k))return;ev.preventDefault();if(ev.repeat)return;if(k==='r')reset();else pulse(k==='arrowup'?1:-1);});
function frame(now){if(prev===null)prev=now;const dt=Math.min(200,now-prev);prev=now;const run=()=>s.phase==='running'||s.phase==='ready'&&pending!==0;
 if(run())carry+=dt;while(carry>=tickMS&&run()){carry-=tickMS;s=step(s,{start:s.phase==='ready',impulse:pending});pending=0;draw();}requestAnimationFrame(frame);}
draw();requestAnimationFrame(frame);
