import {afterGame,available,liveInjury,fitness} from './health.js';
import {coachingAttention} from './ai.js';

// Use the same workload plan for simulated league games and televised games.
// Rotate high-minute roles on tired legs; never grant artificial recovery.
export function seasonMinutes(s,roster){
  const ready=roster.filter(available);
  const attention=coachingAttention(s);
  const advanced=['Hard','Legendary','Dynamic'].includes(s.difficulty);
  const starter=p=>p.rotationSlot?p.rotationSlot.startsWith('starter-'):ready.indexOf(p)<5;
  const rank=p=>{
    if(!advanced)return starter(p)?100+p.ovr:p.ovr;
    return p.ovr+(starter(p)?12:0)-p.fatigue*1.6;
  };
  const ranked=[...ready].sort((a,b)=>rank(b)-rank(a));
  const count=ranked.length;
  const target=s.difficulty==='Easy'?240/Math.max(5,count):Math.round(20+17*attention);
  const starters=ranked.slice(0,5);
  const load=starters.reduce((sum,p)=>sum+p.fatigue,0)/5;
  const recoveryWeight=s.phase==='playoffs'?.8:1.6;
  const rest=advanced?Math.min(13,Math.floor(load*recoveryWeight)):
    s.difficulty==='Normal'?Math.min(5,Math.floor(load*.55)):0;
  const bench=Math.min(Math.max(0,count-5),advanced && rest<4?4:7);
  const minutes=Math.max(target-rest,240/(5+bench));
  const reserve=bench?(240-5*minutes)/bench:0;
  return new Map(ranked.map((p,i)=>[p.id,i<5?minutes:i<5+bench?reserve:0]));
}

// Keep the club's medical rolls separate from draws and on-court possessions.
export function settleOpponent(s,team,won,match=null){
  const club={mode:'career',phase:s.phase,difficulty:s.difficulty,medicalDay:s.medicalDay,
    tactics:match?s.aiTactics:null,rng:s.clubMedicalRng??((s.rng^0x5a17e91d)>>>0)};
  const roster=s.aiRosters[team].map(p=>({...p,health:structuredClone(p.health)}));
  const plan=match?null:seasonMinutes(s,roster);
  for(const p of roster){
    const played=match?.sides[1].find(v=>v.id===p.id);
    let minutes=0;
    if(played){
      minutes=match.box[1][p.id].seconds/60;
      p.health=structuredClone(played.health);
      p.injury=played.injury;
    }else if(!match && available(p)){
      minutes=plan.get(p.id);
      if(minutes>0)liveInjury(p,club,minutes*60,1);
    }
    afterGame(p,club,minutes,won,true);
  }
  s.aiRosters[team]=roster;
  s.clubMedicalRng=club.rng;
}

export function availabilityCost(roster){
  const top=players=>players.sort((a,b)=>b-a).slice(0,8).reduce((sum,rating)=>sum+rating,0)/8;
  return top(roster.map(p=>p.ovr))-top(roster.filter(available).map(p=>p.ovr*fitness(p)));
}
