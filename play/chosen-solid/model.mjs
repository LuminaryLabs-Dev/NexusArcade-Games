export const floor=[
 {x:0,w:112,y:179,type:'neutral'},
 {x:140,w:75,y:158,type:'copper'},
 {x:246,w:74,y:183,type:'glass'},
 {x:350,w:71,y:151,type:'cloth'},
 {x:454,w:88,y:182,type:'neutral'}
];
export const types=['copper','glass','cloth'];
const DT=1/120,V=126,J=-325,G=780,R=8;
export const fresh=()=>({x:55,foot:179,vx:0,vy:0,support:0,material:'copper',jumpHeld:false,outcome:'playing',tick:0});
export function step(s,axis,jump,material){
 if(s.outcome!=='playing')return s;
 if(types.includes(material))s.material=material;
 const active=p=>p.type==='neutral'||p.type===s.material;
 if(s.support!==null&&!active(floor[s.support]))s.support=null;
 const pressed=jump&&!s.jumpHeld;s.jumpHeld=jump;
 if(s.support!==null&&pressed){s.support=null;s.vy=J;}
 const before=s.foot;
 s.vx=Math.max(-1,Math.min(1,axis))*V;s.x=Math.max(R,Math.min(542-R,s.x+s.vx*DT));
 if(s.support!==null){
  const p=floor[s.support];if(s.x+R<p.x||s.x-R>p.x+p.w)s.support=null;
 }
 if(s.support===null){
  s.vy+=G*DT;s.foot+=s.vy*DT;
  const fits=floor.map((p,i)=>({p,i})).filter(({p})=>active(p)&&s.x+R>=p.x&&s.x-R<=p.x+p.w&&s.foot>=p.y&&before<=p.y).sort((a,b)=>a.p.y-b.p.y);
  if(s.vy>=0&&fits.length){s.support=fits[0].i;s.foot=fits[0].p.y;s.vy=0;}
 }
 if(s.support===floor.length-1&&s.x>480)s.outcome='won';
 else if(s.foot>280)s.outcome='fell';
 s.tick++;return s;
}
