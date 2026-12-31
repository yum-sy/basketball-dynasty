// A coaching identity is a saved tactical commitment, never a second
// accuracy modifier. A coach can adapt mid-game without rewriting history.
export const coachStyles=[
 {id:'relay',name:['패스와 컷','Pass & cut'],offense:'Motion Offense',defense:'Switch Defense',tempo:0,outside:0,
  detail:['균형 · 컷인과 패스 / 수비 미스매치','Balanced · cuts and passing / mismatches']},
 {id:'pace',name:['속공과 압박','Pace & pressure'],offense:'Run and Gun',defense:'Full Court Press',tempo:1,outside:-1,
  detail:['빠른 골밑 공략 / 피로·파울 부담','Fast rim attacks / fatigue and fouls']},
 {id:'arc',name:['외곽 주도','Arc control'],offense:'Five Out',defense:'3-2 Zone',tempo:0,outside:1,
  detail:['보통 속도 · 외곽 중심 / 골밑 노출','Normal pace · threes / exposed paint']},
 {id:'paint',name:['골밑 장악','Paint control'],offense:'Post Up',defense:'2-3 Zone',tempo:-1,outside:-1,
  detail:['느린 골밑 공략 / 외곽 노출','Slow inside game / open threes']}
];
export const coachStyle=id=>coachStyles.find(style=>style.id===id);
export function familiarityCost(state,plan){
  return plan.offense===state.tactics.offense && plan.defense===state.tactics.defense?0:Math.min(12,state.familiarity??0);
}
export function styleLog(state,match){
  const plan=state.mode==='career' && coachStyle(state.coachStyle);
  if(!plan)return {};
  let hits=0,total=0;
  for(const {side,court} of match.events){
    const key=side===0?'offense':'defense';
    if(!court?.[key])continue;
    total++;
    if(court[key]===plan[key])hits++;
  }
  return {coach:{id:plan.id,hits,total}};
}
export function coachingRecord(s){
  const rows=new Map();
  let wins=0,post=0;
  for(const game of s.history){
    if(game.won){wins++;if(game.phase==='playoffs')post++;}
    if(!game.coach || !coachStyle(game.coach.id))continue;
    const {id,hits,total}=game.coach;
    const row=rows.get(id)??{wins:0,losses:0,hits:0,total:0};
    row[game.won?'wins':'losses']++;
    row.hits+=hits;row.total+=total;
    rows.set(id,row);
  }
  const titles=new Set([...s.seasons,s].filter(row=>row.champion===s.team).map(row=>row.season));
  return {wins,losses:s.history.length-wins,post,titles:titles.size,rows};
}
