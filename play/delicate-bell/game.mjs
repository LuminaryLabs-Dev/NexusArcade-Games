import {fresh,advance,predict,slopes,maxActions} from './model.mjs';
const $=id=>document.getElementById(id), scene=$('scene');
const route=slopes.reduce((p,g,i)=>[...p,[52+94*(i+1),p[i][1]-g*15]],[[52,247]]);
const ridge=route.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ');
$('ridge').innerHTML=`<path d="M0 ${route[0][1]}L${route[0].join(' ')} ${ridge.slice(ridge.indexOf('L'))}L660 ${route.at(-1)[1]}V310H0Z" fill="#595367" stroke="#c0a596" stroke-width="3"/>`;
let s=fresh();
function draw(){
 const ready=s.phase==='ready',p=predict(s),[x,y]=route[s.at],q=route.at(-1),width=Math.max(-19,Math.min(19,s.swing*5));
 $('hills').innerHTML=route.slice(1).map(([tx,ty],i)=>`<g><circle cx="${tx}" cy="${ty+14}" r="${i===s.at?6:3.5}" fill="${i===s.at?'#ffdc90':'#c0a99c'}"/><text x="${tx}" y="${ty+37}">${i+1}</text></g>`).join('');
 $('shelter').innerHTML=`<path d="M${q[0]-20} ${q[1]}v-22l20-15 20 15v22M${q[0]-6} ${q[1]}v-13h12v13" fill="#bb8678" stroke="#e4b698" stroke-width="3"/>`;
 $('goat').setAttribute('transform',`translate(${x} ${y})`);
 $('head').setAttribute('transform',`rotate(${-s.head*10} 12 -30)`);
 $('clapper').setAttribute('x2',width);$('clapper-ball').setAttribute('cx',width);
 $('bell-label').textContent=s.last==='ring'||s.last==='woke'?'RING':'Swing '+s.swing;
 $('status').textContent=s.phase==='won'?'Home. The kid is still asleep.':s.last==='woke'?'Third ring. The kid woke up.':s.last==='tired'?'No beats left. Restart for another crossing.':s.last==='ring'?'The bell rang. Check the next slope.':s.last==='wait'?'The clapper settled.':'Counter the next slope, then step.';
 $('forecast').textContent=`Ledge ${s.at}/6 · ${maxActions-s.actions} beats left · ${s.rings}/3 rings`+(p?` · Head ${s.head}, slope ${slopes[s.at]}, next swing ${p.swing} (${p.ring?'ring':'quiet'})`:'');
 $('up').disabled=!ready||s.head>=2;$('down').disabled=!ready||s.head<=-2;$('wait').disabled=$('step').disabled=!ready;
 $('step').classList.toggle('quiet',!!p&&!p.ring);
 Object.assign(scene.dataset,{phase:s.phase,at:s.at,actions:s.actions,rings:s.rings,swing:s.swing,head:s.head,last:s.last,next:p?.swing??''});
}
function act(k){s=k==='restart'?fresh():advance(s,k);draw();}
for(const k of ['down','up','step','wait','restart'])$(k).onclick=()=>act(k);
document.addEventListener('keydown',e=>{
 const k={ArrowDown:'down',ArrowUp:'up',Space:'step',KeyW:'wait',KeyR:'restart'}[e.code];
 if(!k||(e.code==='Space'&&e.target instanceof HTMLButtonElement&&!e.repeat))return;
 e.preventDefault();if(!e.repeat)act(k);
});
draw();
