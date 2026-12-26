// The bonus follows the opening seed, independent of settings, draws and scouting.
// It changes the incentive, never the team's ratings or the shot RNG.
const themes=[
  {ko:'페인트존',en:'Paint',keys:['oreb','two']},
  {ko:'수비벽',en:'Stops',keys:['blk','reb']},
  {ko:'공유 농구',en:'Share',keys:['ast','bench']},
  {ko:'승부사',en:'Scorers',keys:['ace','threeMade']},
  {ko:'공수 전환',en:'Transition',keys:['tov','ast']}
];
export function runRule(s){
  if(s.mode!=='legendary'||s.runRulesVersion!==1)return null;
  return themes[(s.goalSeed>>>0)%themes.length];
}

// Beating a franchise from the last failed tower climb counts once per run,
// even if it is a different season of the same franchise.
export function rivalTeam(s){
  if(!runRule(s)||s.rivalBeaten)return null;
  const last=s.seasons?.at(-1);
  return last?.result==='towerLoss'?last.lastDuel?.team??null:null;
}

export function isRevenge(s){
  return s.phase==='regular'&&Boolean(s.opponent)&&rivalTeam(s)===s.opponent;
}

// A connection must be demonstrated in regular games. Track actual credited
// passes, not simultaneous minutes, and group different vintages by identity.
export function recordDuo(s){
  const m=s.lastMatch;
  if(m?.forfeitSide!=null||!m?.sides?.[0]||!m.events)return;
  const passes=new Map();
  let best;
  for(const e of m.events){
    if(e.side!==0||!e.assistId||e.assistId===e.playerId||!e.points)continue;
    const key=e.assistId+'>'+e.playerId;
    const n=(passes.get(key)??0)+1;
    passes.set(key,n);
    if(n>=3&&(!best||n>best.count))best={a:e.assistId,b:e.playerId,count:n};
  }
  if(!best)return;
  const [passer,scorer]=[best.a,best.b].map(id=>m.sides[0].find(p=>p.id===id));
  if(!passer||!scorer)return;
  const key=passer.identityId+'>'+scorer.identityId;
  s.duos??=[];
  const prior=s.duos.find(d=>d.key===key);
  if(prior){
    prior.games++;
    prior.record=Math.max(prior.record,best.count);
  }else s.duos.push({key,passer:passer.name,scorer:scorer.name,games:1,record:best.count});
  s.lastDuo={key,game:s.games,count:best.count,newPair:!prior};
}

export function freshDuo(s){
  // A discovery in game 82 carries into the first tower fixture, not every floor.
  return s.lastDuo && s.lastDuo.game===s.history.length?s.lastDuo:null;
}
