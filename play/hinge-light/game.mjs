import {rig,polygon,evaluate,span,bins} from './model.mjs';
const e=id=>document.getElementById(id);
function add(parent,tag,a){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);parent.append(n);return n;}
const shutters=rig.map(()=>add(e('shutters'),'polygon',{stroke:'#e8bd80','stroke-width':'.55'}));
const pins=rig.map(({x,y},i)=>{
 const g=add(e('pins'),'g',{transform:`translate(${x} ${y})`});add(g,'circle',{r:2.9,fill:'#253435',stroke:'#efc88c','stroke-width':'.5'});
 add(g,'text',{y:1.45,'text-anchor':'middle','font-size':4,fill:'#fff0cd'}).textContent=i+1;return g;
});
const rays=add(e('rays'),'path',{fill:'none',stroke:'#e2ca93','stroke-width':'.35','stroke-dasharray':'1 1',opacity:'.52'});
let turns=[0,0,0],selected=0,phase='playing',last='';
function draw(){
 const out=evaluate(turns);
 Object.assign(e('scene').dataset,{turns:turns.join(','),selected,phase,last,fit:out.map(a=>+a.fit).join(',')});
 const proj=polygon(selected,turns[selected]);
 const xx=proj.map(p=>p[0]),yy=proj.map(p=>p[1]);
 const lines=[...new Set([Math.min(...xx),Math.max(...xx)])].map(x=>`M${x} ${Math.max(...yy)}V80`).concat([...new Set([Math.min(...yy),Math.max(...yy)])].map(y=>`M${Math.max(...xx)} ${y}H80`));
 rays.setAttribute('d',lines.join(' '));
 shutters.forEach((n,i)=>{n.setAttribute('points',polygon(i,turns[i]).map(p=>p.join(',')).join(' '));n.setAttribute('fill',i===selected?'#eac87c':'#a47f55');n.setAttribute('stroke-width',i===selected?'.92':'.45');pins[i].setAttribute('opacity',i===selected?'1':'.87');e('pick'+i).setAttribute('aria-pressed',String(i===selected));});
 e('rims').replaceChildren();
 out.forEach(({shadow,target,fit,missing,extra},axis)=>{
  const root=e('strip'+axis);root.replaceChildren();
  for(let i=0;i<bins;i++){
   if(!shadow[i]&&!target[i])continue;const p=i*span/bins,fill=shadow[i]?(target[i]?'#87c9b4':'#dc9c72'):'#263032';
   add(root,'rect',{x:p,y:.6,width:1.98,height:3.8,fill,stroke:target[i]&&!shadow[i]?'#fcdf9e':'none','stroke-width':.22});
   if(shadow[i]&&!target[i])add(root,'path',{d:`M${p} 4.25l1.9 -3.5`,stroke:'#583830','stroke-width':.3});
   if(shadow[i])add(e('rims'),'path',{d:axis?`M80 ${p}v2`:`M${p} 80h2`,stroke:fill,'stroke-width':'1.65'});
  }
  e('fit'+axis).textContent=fit?'Fits':`${missing} missing · ${extra} extra`;
 });
 e('status').textContent=phase==='won'?'Both shadows match. Rig locked.':last==='rejected'?'Rig won’t lock while either wall is off. Adjust and try again.':out.every(a=>a.fit)?'Both cutouts fit. Lock the rig.':`Shutter ${selected+1} selected. One turn changes the live shadows.`;
 for(const id of ['pick0','pick1','pick2','left','right','lock'])e(id).disabled=phase==='won';
}
function pick(i){if(phase==='playing'){selected=i;draw();}}
function turn(d){if(phase==='playing'){turns[selected]=(turns[selected]+d+8)%8;last='';draw();}}
function lock(){if(phase==='playing'){phase=evaluate(turns).every(a=>a.fit)?'won':'playing';last=phase==='won'?'locked':'rejected';draw();}}
function reset(){turns=[0,0,0];selected=0;phase='playing';last='';draw();}
e('left').onclick=()=>turn(-1);e('right').onclick=()=>turn(1);e('restart').onclick=reset;e('lock').onclick=lock;
for(let i=0;i<3;i++)e('pick'+i).onclick=()=>pick(i);
addEventListener('keydown',i=>{const k=i.key.toLowerCase();if(!['1','2','3','arrowleft','arrowright','enter','r'].includes(k))return;i.preventDefault();if(i.repeat)return;if(k==='r')reset();else if(k==='enter')lock();else if(k==='arrowleft'||k==='arrowright')turn(k==='arrowleft'?-1:1);else pick(+k-1);});
draw();
