import {fresh,names,gauges,face,breathe,slide,fits,cap} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene');
let s=fresh();
const hues=['#bf8653','#d59b62','#e1ab75'];
const faultText=xs=>xs.map(f=>names[f.i]+' too '+f.kind).join(', ');
function draw(){
 const order=[[1,2,0],[2,0,1],[0,1,2]][s.face],w=s.dims[order[0]]*12,h=s.dims[order[1]]*12,d=s.dims[order[2]]*4;
 const x=155-w/2-d/2,y=174-h,rx=x+w,cx=x+w/2,cy=y+h/2;
 $('parcel').innerHTML='<ellipse cx="154" cy="184" rx="'+(w/2+23)+'" ry="10" fill="#322b23" opacity=".48"/><g stroke="#684d35" stroke-width="2"><path d="M'+x+' '+y+'l'+d+' -'+d+'h'+w+'l-'+d+' '+d+'Z" fill="#f0c486"/><path d="M'+rx+' '+y+'l'+d+' -'+d+'v'+h+'l-'+d+' '+d+'Z" fill="#9a7045"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="'+hues[s.face]+'"/><path d="M'+(cx-6)+' '+y+'v'+h+'h12v-'+h+'" fill="#daba81" opacity=".62"/><circle cx="'+cx+'" cy="'+cy+'" r="9" fill="#4b6251"/><path d="M'+(cx-4)+' '+cy+'h8" stroke="#f6e5a7"/></g>';
 $('face-label').textContent=names[s.face]+' valve';
 const g=gauges[s.stage],[[i,minW,maxW],[j,minH,maxH]]=g.axes,base=179,fc=475;
 const fw=maxW*13,fh=maxH*13,pw=s.dims[i]*13,ph=s.dims[j]*13;
 const pass=fits(s).length===0;
 $('frame').innerHTML='<path d="M'+(fc-fw/2-10)+' '+base+'v-'+(fh+10)+'h'+(fw+20)+'v'+(fh+10)+'" stroke="url(#steel)" stroke-width="17" fill="none"/><path d="M'+(fc-minW*6.5)+' '+base+'v-'+(minH*13)+'h'+(minW*13)+'v'+(minH*13)+'" stroke="#ffda91" stroke-dasharray="4 4" stroke-width="2" fill="none"/><rect x="'+(fc-pw/2)+'" y="'+(base-ph)+'" width="'+pw+'" height="'+ph+'" rx="4" fill="'+(pass?'#a8ce96':'#d2a067')+'" fill-opacity=".45" stroke="#fff0bc" stroke-width="2"/>';
 $('gauge-label').textContent=g.label;
 const msg=s.phase==='won'?'All three gauges cleared.':s.phase==='burst'?'The parcel burst. An unseen side grew past 9.':s.phase==='late'?'The sorting window closed.':s.last==='blocked'?'Does not fit: '+faultText(s.faults)+'.':s.last==='passed'?'Through. The next gauge keeps your parcel’s shape.':'Gauge '+(s.stage+1)+' / 3 · '+(pass?'Ready to slide':'Adjust the parcel');
 $('status').textContent=msg;
 $('size').textContent=names.map((n,i)=>n+' '+s.dims[i]).join(' · ');
 $('gauge').textContent=g.label+' needs '+g.axes.map(([i,l,h])=>names[i]+' '+l+'–'+h).join(' and ');
 const next=breathe(s);
 $('preview').textContent=s.phase==='ready'?'Next breath on '+names[s.face]+': '+next.dims.join(' / ')+(next.phase==='burst'?' · BURST':'')+' · '+(cap-s.beats)+' breaths left':'';
 for(const id of ['breathe','slide','side0','side1','side2'])$(id).disabled=s.phase!=='ready';
 for(let i=0;i<3;i++)$('side'+i).setAttribute('aria-pressed',s.face===i);
 Object.assign(scene.dataset,{ready:true,phase:s.phase,stage:s.stage,face:s.face,dims:s.dims.join(','),beats:s.beats,faults:s.faults.map(f=>f.kind).join(','),fits:pass});
}
function update(x){s=x;draw();}
for(let i=0;i<3;i++)$('side'+i).onclick=()=>update(face(s,i));
$('breathe').onclick=()=>update(breathe(s));$('slide').onclick=()=>update(slide(s));$('restart').onclick=()=>update(fresh());
document.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();if(e.repeat||!['1','2','3',' ','w','r'].includes(k)||k===' '&&e.target instanceof HTMLButtonElement)return;
 e.preventDefault();if(k==='r')update(fresh());else if(k==='w')update(breathe(s));else if(k===' ')update(slide(s));else update(face(s,Number(k)-1));
});
draw();
