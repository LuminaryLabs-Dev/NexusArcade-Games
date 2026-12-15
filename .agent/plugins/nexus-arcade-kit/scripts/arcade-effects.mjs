// Cosmetic only. Use committed simulation events. No DOM, global clock or game RNG.
export function space({width,height,unitsPerMetre=1}){
 if(![width,height,unitsPerMetre].every(n=>Number.isFinite(n)&&n>0))throw Error('Positive logical dimensions and units required');
 return {
  metres:n=>n*unitsPerMetre,
  fit(w,h){
   if(![w,h].every(n=>Number.isFinite(n)&&n>0))throw Error('Viewport');
   const scale=Math.min(w/width,h/height),left=(w-width*scale)/2,top=(h-height*scale)/2;
   return {scale,left,top,point(x,y){
    x=(x-left)/scale;y=(y-top)/scale;
    return x<0||y<0||x>width||y>height?null:{x,y};
   }};
  }
 };
}
export function particles({capacity=96,seed=1,reducedMotion=false}={}){
 if(!Number.isInteger(capacity)||capacity<1||capacity>4096)throw Error('Particle capacity');
 const pool=Array.from({length:capacity},()=>({life:0}));
 let cursor=0,state=seed>>>0,quiet=reducedMotion;
 function random(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
 function clear(){for(const p of pool)p.life=0;cursor=0}
 return {
  clear,reduce(on){quiet=!!on;if(quiet)clear()},
  burst({x,y,z=0,count=12,speed=1,lifetime=.35,radius=.06,color='#82fff2'}){
   if(quiet)return 0;
   if(![x,y,z,speed,lifetime,radius].every(Number.isFinite)||lifetime<=0||radius<=0||speed<0||!Number.isSafeInteger(count)||count<0)throw Error('Particle dimensions');
   const n=Math.min(count,capacity);
   for(let i=0;i<n;i++){
    const p=pool[cursor++%capacity],a=random()*Math.PI*2,v=speed*(.4+.6*random());
    p.x=x;p.y=y;p.z=z;p.vx=Math.cos(a)*v;p.vy=Math.sin(a)*v;p.vz=(random()-.5)*v;
    p.total=p.life=lifetime;p.radius=radius;p.color=color;
   }
   return n;
  },
  step(seconds){
   if(!Number.isFinite(seconds)||seconds<0)throw Error('Time in seconds');
   for(const p of pool)if(p.life>0){p.life-=seconds;p.x+=p.vx*seconds;p.y+=p.vy*seconds;p.z+=p.vz*seconds}
  },
  draw(emit){for(const p of pool)if(p.life>0)emit(p.x,p.y,p.z,p.radius,p.color,p.life/p.total)}
 };
}
