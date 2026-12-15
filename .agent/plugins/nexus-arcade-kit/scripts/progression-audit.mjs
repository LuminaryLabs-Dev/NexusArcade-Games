// Count a strategy only on an observed outcome that advanced the same objective.
export function progression(scope,runs){
 const byStrategy={},patterns=new Set(),inputs=new Set();
 for(const s of scope.strategies){
  const wins=runs.filter(r=>r.strategy===s.id&&scope.outcomes.success.includes(r.end.state)&&r.end[scope.progressKey]>r.start[scope.progressKey]&&r.actions.length);
  byStrategy[s.id]=wins.map(r=>r.id);
  for(const r of wins){patterns.add(r.start.pattern);inputs.add(r.actions.map(a=>a.key).join(','))}
 }
 const viable=Object.values(byStrategy).filter(r=>r.length).length;
 return {objective:scope.primaryObjective,byStrategy,metrics:{viable:Math.min(viable,inputs.size),clearedPatterns:patterns.size}};
}
