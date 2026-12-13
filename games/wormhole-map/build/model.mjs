export const grid=6;
const mark=(x,y,kind='hole')=>Object.freeze({x,y,kind});
const leaf=(name,marks,start,target)=>Object.freeze({name,marks:Object.freeze(marks),start:Object.freeze(start),target:Object.freeze(target)});
export const leaves=Object.freeze([
 leaf('Canal survey',[mark(0,0),mark(2,0),mark(0,1)],{x:1,y:2,r:0},{x:3,y:1,r:1}),
 leaf('Boundary register',[mark(0,0),mark(1,0),mark(1,2),mark(0,2,'stain')],{x:1,y:1,r:0},{x:3,y:3,r:2}),
]);
const point=(x,y,r)=>[[x,y],[-y,x],[-x,-y],[y,-x]][r];
export const marksAt=(leaf,pose)=>leaf.marks.map(m=>{const [x,y]=point(m.x,m.y,pose.r);return {x:x+pose.x,y:y+pose.y,kind:m.kind};});
export const onGrid=(leaf,pose)=>marksAt(leaf,pose).every(m=>m.x>=0&&m.x<grid&&m.y>=0&&m.y<grid);
const id=m=>m.kind+':'+m.x+':'+m.y;
export function count(leaf,pose){
 const expected=new Set(marksAt(leaf,leaf.target).map(id));return marksAt(leaf,pose).filter(m=>expected.has(id(m))).length;
}
export const create=()=>({index:0,pose:{...leaves[0].start},locked:0,history:[],done:false});
export function adjust(s,dx,dy,dr){
 if(s.done||![dx,dy,dr].every(Number.isInteger))return false;
 const pose={x:s.pose.x+dx,y:s.pose.y+dy,r:((s.pose.r+dr)%4+4)%4};
 if(!onGrid(leaves[s.index],pose))return false;
 if(pose.x===s.pose.x&&pose.y===s.pose.y&&pose.r===s.pose.r)return false;
 s.history.push(s.pose);s.pose=pose;return true;
}
export function undo(s){if(s.done||!s.history.length)return false;s.pose=s.history.pop();return true;}
export function check(s){
 if(s.done)return {kind:'finished'};
 const leaf=leaves[s.index],matched=count(leaf,s.pose);
 if(matched!==leaf.marks.length)return {kind:'miss',matched,total:leaf.marks.length};
 s.locked++;
 if(s.locked===leaves.length){s.done=true;return {kind:'finished',matched};}
 s.index++;s.pose={...leaves[s.index].start};s.history=[];
 return {kind:'locked',matched};
}
