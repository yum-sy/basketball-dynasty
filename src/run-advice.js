import {projectedMinutes} from './rotation-strategy.js';

const grade=(player,keys)=>keys.reduce((n,k)=>n+(player.attributes?.[k]??player.ovr),0)/keys.length;
const wing=['threePoint','offBallMovement'], cut=['insideScoring','driving','offBallMovement'];
const threats=[
  {defense:'perimeterDefense',finish:wing,action:['킥아웃','Kick out'],read:['외곽 수비','Perimeter D']},
  {defense:'interiorDefense',finish:cut,action:['컷인','Back cut'],read:['골밑 수비','Inside D']},
  {defense:'defensiveRebound',finish:['offensiveRebound','insideScoring'],action:['풋백','Putback'],read:['수비 리바운드','DREB']}
];

function rotation(s){
  const minutes=projectedMinutes(s);
  return s.roster.filter(p=>minutes[p.id]>0);
}

// Compare the eight strongest historical cards. This rough read never calls
// the paid scout or reveals the CPU's lineup, playbook or a simulated result.
export function routePair(s,pool,other=null){
  const opponents=[...pool].map(x=>x.player).sort((a,b)=>b.ovr-a.ovr).slice(0,8);
  if(!opponents.length)return null;
  const players=rotation(s);
  let best=null,alternative=null;
  for(const target of threats){
    // Compare the specialists, not centers' perimeter skills or guards'
    // rebounding. These ratings are for the historical cards, not live odds.
    const marks=opponents.map(p=>grade(p,[target.defense])).sort((a,b)=>b-a).slice(0,3);
    const resistance=marks.reduce((n,v)=>n+v,0)/marks.length;
    for(const a of players)for(const b of players){
      if(a.id===b.id)continue;
      const creator=target.defense==='defensiveRebound'?wing:['passing','ballHandling'];
      const score=(grade(a,creator)+grade(b,target.finish))/2-resistance;
      const candidate={a,b,target,score,resistance};
      if(!best||score>best.score)best=candidate;
      if(other&&target!==other.target&&(!alternative||score>alternative.score))alternative=candidate;
    }
  }
  // Keep the same idea when it is clearly stronger. Near ties let the
  // second route explore a different way to play without granting a bonus.
  return alternative&&alternative.score>=best.score-3?alternative:best;
}

export function shotHint(s,key){
  if(key!=='threeMade' && key!=='two')return null;
  const keys=key==='threeMade'?wing:cut;
  return rotation(s).sort((a,b)=>grade(b,keys)-grade(a,keys))[0];
}

// Archive a directly observed scorer + scheme combination (not a claim that
// the scheme caused the basket). Free throws and forfeits have no credit.
export function rivalMemory(m){
  if(m.forfeitSide!=null||!m.sides?.[1])return {};
  const totals=new Map();
  let best;
  for(const e of m.events??[]){
    const offense=e.court?.offense;
    if(e.side!==1||!offense||!(e.points>=2)||e.type==='free')continue;
    const scorer=m.sides[1].find(p=>p.id===e.playerId);
    if(!scorer?.name)continue;
    const key=scorer.id+'|'+offense;
    const points=(totals.get(key)??0)+e.points;
    totals.set(key,points);
    if(!best||points>best.points)best={name:scorer.name,offense,points};
  }
  return best?{rivalPlay:best}:{};
}

export function priorPlay(play,{localize,h,tacticLabels,rosterText:t}){
  if(!play||!Object.hasOwn(tacticLabels,play.offense)||typeof play.name!=='string'||!Number.isInteger(play.points))return '';
  return h(localize(play.name)+' · '+localize(tacticLabels[play.offense])+t('에서 '+play.points+'점',' · '+play.points+' pts'));
}
