import {specializations} from './identity-branches.js';
import {available} from './health.js';
import {positions} from './rules.js';

const starters=positions.map(pos=>'starter-'+pos);
const backups=positions.map(pos=>'backup-'+pos);
export const rotationSlots=[...starters,'sixth',...backups,'reserve'];
export const roleMinutes=slot=>slot?.startsWith('starter-')?31:slot==='sixth'?25:slot==='reserve'?5:11;
const fit=(player,pos)=>player.pos===pos?3:player.secondaryPositions?.includes(pos)?2:
  Math.abs(positions.indexOf(player.pos)-positions.indexOf(pos))===1?1:0;

const offenseSkills={
  'Pick and Roll':[['passing','ballHandling'],['insideScoring','offBallMovement']],
  'Five Out':[['threePoint','passing'],['threePoint','offBallMovement']],
  'Motion Offense':[['offBallMovement','passing'],['offBallMovement','passing']],
  'Triangle Offense':[['passing','basketballIQ'],['postScoring','passing']],
  'Run and Gun':[['speed','passing'],['speed','driving']],
  'Isolation':[['ballHandling','driving'],['insideScoring','strength']],
  'Post Up':[['passing','threePoint'],['postScoring','strength']]
};
const defenseSkills={
  'Switch Defense':['perimeterDefense','speed'], 'Full Court Press':['steal','stamina'],
  'Double Team':['speed','steal'], '2-3 Zone':['interiorDefense','defensiveRebound'],
  '3-2 Zone':['perimeterDefense','steal'], 'Drop Coverage':['interiorDefense','block']
};
export function tacticalRating(p,pos,tactics){
  const big=pos==='PF'||pos==='C';
  const attack=offenseSkills[tactics?.offense]?.[Number(big)]??['passing','insideScoring'];
  const defense=defenseSkills[tactics?.defense]??[big?'interiorDefense':'perimeterDefense','basketballIQ'];
  const mean=keys=>keys.reduce((sum,key)=>sum+(p.attributes?.[key]??p.ovr),0)/keys.length;
  return .35*p.ovr+.40*mean(attack)+.25*mean(defense);
}

// Assign a five-position unit jointly so a versatile wing does not displace
// the only available point guard. Masks describe occupied positions, not players.
function assignUnit(pool,slots,score){
  let states=new Map([[0,{total:0,picks:{}}]]);
  for(const p of pool){
    const next=new Map(states);
    for(const [mask,state] of states){
      for(let i=0;i<slots.length;i++){
        const bit=1<<i;
        if(mask&bit)continue;
        const total=state.total+score(p,slots[i].split('-')[1]);
        const occupied=mask|bit;
        if(next.has(occupied)&&next.get(occupied).total>=total)continue;
        next.set(occupied,{total,picks:{...state.picks,[slots[i]]:p.id}});
      }
    }
    states=next;
  }
  return [...states.values()].sort((a,b)=>Object.keys(b.picks).length-Object.keys(a.picks).length || b.total-a.total)[0].picks;
}
export function autoAssignments(s,mode){
  if(!['overall','balanced','tactical'].includes(mode))throw Error('라인업을 확인하세요.');
  const path=s.mode==='legendary' && specializations[s.identity?.id]?.find(b=>b.key===s.identity.branch);
  const rating=(p,pos)=>{
    if(mode!=='tactical')return p.ovr;
    const base=tacticalRating(p,pos,s.tactics);
    if(!path)return base;
    return .72*base+.28*path.keys.reduce((sum,k)=>sum+(p.attributes?.[k]??p.ovr),0)/path.keys.length;
  };
  const live=s.match?.sides[0];
  const eligible=p=>available(live?.find(v=>v.id===p.id)??p) && (s.match?.box[0]?.[p.id]?.pf??0)<6;
  const priority=p=>eligible(p)?(p.minutes===0?1:2):0;
  const score=(p,pos)=>priority(p)*10000+rating(p,pos)+fit(p,pos)*(mode==='overall'?.0001:mode==='balanced'?150:5);
  const plan=assignUnit(s.roster,starters,score);
  const rest=s.roster.filter(p=>!Object.values(plan).includes(p.id));
  rest.sort((a,b)=>priority(b)-priority(a) || rating(b,b.pos)-rating(a,a.pos));
  if(rest.length)plan.sixth=rest.shift().id;
  Object.assign(plan,assignUnit(rest,backups,score));
  const reserve=rest.find(p=>!Object.values(plan).includes(p.id));
  if(reserve)plan.reserve=reserve.id;
  return plan;
}
export function rosterAssignments(s){
  const plan={},used=new Set();
  for(const slot of rotationSlots){
    const id=s.rotationPlan?.[slot];
    if(id && !used.has(id) && s.roster.some(p=>p.id===id)){plan[slot]=id;used.add(id);}
  }
  // Keep legacy starter/bench order, assigning positions within each unit.
  // Missing contracts and new recruits can fill only still-unassigned slots.
  const incoming=s.roster.filter(p=>!used.has(p.id));
  const fillPositions=slots=>{
    const vacant=slots.filter(slot=>!plan[slot]);
    const unit=incoming.splice(0,vacant.length);
    Object.assign(plan,assignUnit(unit,vacant,fit));
  };
  fillPositions(starters);
  if(!plan.sixth && incoming.length)plan.sixth=incoming.shift().id;
  fillPositions(backups);
  if(!plan.reserve && incoming.length)plan.reserve=incoming.shift().id;
  return plan;
}
export function setRosterPlan(s,plan){
  s.rotationPlan=plan;
  const ids=rotationSlots.map(slot=>plan[slot]).filter(Boolean);
  s.roster.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));
  if(s.match){
    const live=s.match.sides[0];
    s.match.sides[0]=[...ids.map(id=>live.find(p=>p.id===id)).filter(Boolean),...live.filter(p=>!ids.includes(p.id))];
    for(const p of live)p.rotationSlot=rotationSlots.find(slot=>plan[slot]===p.id);
  }
}
