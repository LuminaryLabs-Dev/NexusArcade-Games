export const TICKS_PER_RUN=300*60, GATE_METERS=25, GATE_POINTS=100;
export const initialScore=()=>({start:null,elapsed:0,gate:0,points:0,locked:false});
export function updateScore(score,ride){
 if(score.locked)return score;
 if(score.start===null)return ride.events.some(e=>e.kind==='launch')?{...score,start:ride.tick}:score;
 const elapsed=Math.min(TICKS_PER_RUN,ride.tick-score.start);
 const gate=Math.max(score.gate,Math.floor(ride.s/GATE_METERS));
 return {start:score.start,elapsed,gate,points:gate*GATE_POINTS,locked:elapsed===TICKS_PER_RUN};
}
