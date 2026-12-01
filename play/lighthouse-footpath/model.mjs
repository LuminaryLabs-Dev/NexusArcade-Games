export const posts={
 shore:{x:0,y:1,name:'Shore'},inlet:{x:0,y:0,name:'Inlet',lamp:1},hub:{x:1,y:1,name:'Fork'},
 point:{x:1,y:0,name:'Headland',lamp:2},bar:{x:2,y:1,name:'Sandbar'},base:{x:3,y:1,name:'Low Steps'},
 east:{x:3,y:0,name:'East Beacon',lamp:4},ridge:{x:4,y:0,name:'Ridge'},light:{x:5,y:0,name:'Lighthouse'}
};
export const paths=[
 ['shore','inlet',0,2],['shore','hub'],['hub','point'],['hub','bar',2],['bar','base'],
 ['base','east',0,4],['east','ridge',4],['ridge','light',7]
];
export const fresh=()=>({at:'shore',lit:0});
export const open=(s,[,,on=0,off=0])=>(s.lit&on)===on&&(s.lit&off)===0;
export const won=s=>s.at==='light'&&s.lit===7;
export function travel(s,to){
 if(won(s))return {why:'complete'};
 const edge=paths.find(([a,b])=>(a===s.at&&b===to)||(b===s.at&&a===to));
 return !edge?{why:'other'}:!open(s,edge)?{why:'gate'}:{state:{at:to,lit:s.lit}};
}
export function illuminate(s){
 const p=posts[s.at];return !p.lamp||(s.lit&p.lamp)?null:{at:s.at,lit:s.lit|p.lamp};
}
