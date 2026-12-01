export const jobs=[
 {name:'Bench gauge',parts:[[2,2],[1,3],[4,4],[7,1],[4,3]],bands:[[0,4],[-3,1],[-1,-1]],height:7},
 {name:'Dial head',parts:[[2,1],[4,1],[7,3],[6,4],[3,3]],bands:[[0,4],[-4,-1],[-1,-1]],height:5}
];
export const fresh=()=>[];
export function inspect(job,stack){
 return stack.reduce(({x,h},[i,flip])=>({x:x+job.parts[i][0]*(flip?-1:1),h:h+job.parts[i][1]}),{x:0,h:0});
}
export function request(job,stack,i,flip){
 if(stack.length===3)return {ok:false,reason:'complete'};
 if(!Number.isInteger(i)||!job.parts[i]||stack.some(([part])=>part===i))return {ok:false,reason:'unavailable'};
 const trial=[...stack,[i,Boolean(flip)]], {x,h}=inspect(job,trial),[lo,hi]=job.bands[stack.length];
 if(x<lo||x>hi)return {ok:false,reason:'offset',x,h};
 if(trial.length===3&&h!==job.height)return {ok:false,reason:'height',x,h};
 return {ok:true,stack:trial,x,h,won:trial.length===3};
}
export const undo=stack=>stack.slice(0,-1);
