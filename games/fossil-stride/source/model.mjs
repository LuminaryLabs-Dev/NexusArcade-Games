export const tread=Object.freeze({1:2,2:2,3:2});
const trail=(name,end,stones,imprints)=>Object.freeze({name,end,stones:Object.freeze(stones),imprints:Object.freeze(Object.fromEntries(Object.entries(imprints).map(([x,v])=>[x,Object.freeze(v)])))});
export const trails=Object.freeze([
 trail('Pebble Trench',13,[0,1,2,4,6,9,12,13],{0:[1],2:[2],6:[3],12:[1]}),
 trail('Split Shelf',12,[0,1,2,3,4,5,7,8,10,11,12],{0:[1,2],1:[2],4:[3],5:[3],10:[1],11:[1]})
]);
export const create=(index=0)=>({index,x:0,stride:null,left:0,moves:0,status:'ready',note:'Fit a footprint to make your first step.'});
export const available=s=>trails[s.index].imprints[s.x]??[];
export function fit(s,stride){
 if(!['ready','walking'].includes(s.status)||!available(s).includes(stride))return false;
 s.stride=stride;s.left=tread[stride];s.status='walking';s.note='Stride '+stride+' fitted · '+s.left+' steps left.';return true;
}
export function step(s,dir=1){
 if(s.status!=='walking'||s.left<=0||![-1,1].includes(dir))return false;
 const t=trails[s.index],to=s.x+dir*s.stride;s.moves++;s.left--;
 if(!t.stones.includes(to)){s.status='fell';s.note='No stone at that landing. Retry and choose a different stride.';return true;}
 s.x=to;
 if(to===t.end){s.status='won';s.note='Trail crossed in '+s.moves+' steps.';}
 else if(!s.left&&!available(s).length){s.status='stranded';s.note='Tread spent with no footprint nearby. Retry and change your route.';}
 else if(!s.left){s.note='Tread spent. Borrow a stride from this footprint.';}
 else{s.note='Landed on stone '+to+' · '+s.left+' steps left.';}
 return true;
}
