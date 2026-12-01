import{bends,patchLength,speedLimit,fresh,start,drop,step}from'./model.mjs';
const $=id=>document.getElementById(id),path=$('route'),length=path.getTotalLength();
let s=fresh(),prev=0,acc=0,painted=-1,feedback='';
const tick=1000/120;
const point=n=>path.getPointAtLength(Math.max(0,Math.min(length,n*length/530)));
const line=(a,b)=>Array.from({length:12},(_,i)=>point(a+(b-a)*i/11)).map((p,i)=>(i?'L':'M')+p.x.toFixed(2)+','+p.y.toFixed(2)).join('');
function add(){
 if(s.phase==='ready'){start(s);feedback='Watch the lead cart approach the first drop window.';}
 else if(s.phase==='running'){
  if(drop(s))feedback='Patch down.';
  else feedback='No patch dropped. Check your remaining stock and spacing.';
 }
 draw();
}
function reset(){s=fresh();prev=0;acc=0;feedback='';painted=-1;draw();}
$('fire').onclick=add;$('restart').onclick=reset;
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;if(e.code==='KeyR'){e.preventDefault();reset();}else if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();add();}});
document.addEventListener('visibilitychange',()=>{prev=0;acc=0;});
$('guides').innerHTML=bends.map((x,i)=>{const p=point(x),y=p.y+(i===0?24:-16);return '<path d="'+line(x-43,x-20)+'" fill="none" stroke="#e4bd75" stroke-width="3" stroke-dasharray="4 3"/><circle cx="'+p.x+'" cy="'+p.y+'" r="5" fill="#e2a78a" stroke="#371d22"/><text x="'+(p.x+5)+'" y="'+y+'" font-family="monospace" font-size="12" fill="#f8dbb5">TURN '+(i+1)+'</text>';}).join('');
function cart(n,color){
 const p=point(n),a=point(n-1.5),b=point(n+1.5),deg=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
 return '<g transform="translate('+p.x+' '+p.y+') rotate('+deg+')"><rect x="-11" y="-6" width="22" height="12" rx="3" fill="'+color+'" stroke="#262531" stroke-width="1.5"/><path d="M0 -4H5V4H0Z" fill="#423d3f"/><path d="M8 -3v6" stroke="#fff2d3" stroke-width="2"/></g>';
}
function draw(){
 const has=s.patches.length<bends.length,next=bends[s.patches.length],gap=next-s.lead,ok=s.phase==='running'&&has&&gap>=20&&gap<=43;
 const show=s.phase==='ready'?'Start run':'Drop patch';
 if($('fire').textContent!==show)$('fire').textContent=show;
 $('fire').toggleAttribute('data-window',ok);$('fire').disabled=!(s.phase==='ready'||(s.phase==='running'&&has));
 $('turns').textContent=s.cleared+'/3 TURNS · '+(3-s.patches.length)+' PATCHES';
 $('speed').textContent=Math.ceil(s.speed)+' / '+speedLimit+' AT TURN';
 $('cue').textContent=s.phase==='ready'?'Start, then wait for DROP NOW.':s.phase!=='running'?'Run finished.':!has?'No patches left. Watch the follower.':ok?'DROP NOW · turn '+(s.patches.length+1):gap<20?'Window passed for turn '+(s.patches.length+1):'Approaching drop window '+(s.patches.length+1);
 const status=s.phase==='won'?'All three turns cleared.':s.phase==='lost'?'The follower entered turn '+(s.cleared+1)+' too fast.':feedback||'Start when you’re ready.';
 if($('status').textContent!==status)$('status').textContent=status;
 if(painted!==s.patches.length){$('patches').innerHTML=s.patches.map(x=>'<path d="'+line(x,x+patchLength)+'" fill="none" stroke="#efbd61" stroke-width="5" stroke-dasharray="4 2"/>').join('');painted=s.patches.length;}
 $('carts').innerHTML=cart(s.lead,'#f5d47f')+cart(s.trail,'#7dcadd');
 Object.assign($('scene').dataset,{ready:'true',state:s.phase,lead:s.lead.toFixed(2),turns:s.cleared,patches:s.patches.length,tick:s.tick,window:ok});
}
function frame(t){if(prev)acc+=Math.min(50,t-prev);prev=t;while(acc>=tick){step(s);acc-=tick;}draw();requestAnimationFrame(frame);}
draw();requestAnimationFrame(frame);
