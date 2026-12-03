import {intervalDays,recoverySession,trainingLoad} from './health.js';
import {rules} from './rules.js';

const positionDrills={PG:['passing','ballHandling','speed'],SG:['threePoint','midrange','offBallMovement'],SF:['driving','perimeterDefense','insideScoring'],PF:['postScoring','defensiveRebound','strength'],C:['interiorDefense','defensiveRebound','block']};
export function trainingRatings(p,category){return rules.training[category]??(category==='general'?(positionDrills[p.pos]??[]):[]);}
const intensities={low:.65,normal:1,high:1.45};
export function trainingRestriction(p,s,category){
  if(p.trainedAt===s.trainingDay)return 'complete';
  if(category!=='recovery' && p.injury)return 'injured';
  if(category!=='recovery' && p.fatigue>75)return 'tired';
  return '';
}
function snapshot(p,keys,s,category){
  return {
    specialization:rules.training[category]?keys.reduce((sum,key)=>sum+(p.specialization?.[key]??0),0)/keys.length:null,
    ovr:p.ovr,growth:p.growth??0,condition:p.condition??100,fatigue:p.fatigue??0,stress:p.stress??20,
    injury:p.injury??0,injuryDays:p.health?.daysRemaining || (p.injury??0)*intervalDays(s),durability:p.health?.residualDurability??p.attributes?.durability??65,attributes:Object.fromEntries(keys.filter(k=>Number.isFinite(p.attributes?.[k])).map(k=>[k,p.attributes[k]]))
  };
}
// The planner runs the same session on copies but never rolls a medical event.
export function trainingSession(s,{team=false,id,category='general',intensity='normal'},refresh,preview=false){
  const load=intensities[intensity];
  if(!load || !['general','recovery','tactics',...Object.keys(rules.training)].includes(category))throw Error('훈련 설정을 확인하세요.');
  const selected=team?s.roster:s.roster.filter(p=>p.id===id);
  if(!team && !selected.length && !preview)throw Error('선수를 선택하세요.');
  const report={day:s.trainingDay,category,intensity,team,players:[],familiarityBefore:s.familiarity??0,familiarityAfter:s.familiarity??0};
  for(const p of selected){
    const restriction=trainingRestriction(p,s,category);
    if(restriction)continue;
    const keys=trainingRatings(p,category);
    const before=snapshot(p,keys,s,category);
    p.trainedAt=s.trainingDay;
    if(category==='recovery')recoverySession(p,s);
    else{
      const ageRate=p.age<=21?1.5:p.age<=24?1.25:p.age<=27?1:p.age<=30?.7:p.age<=33?.4:p.age<=36?.15:.05;
      const specialist=Object.values(s.coachProfiles??{}).includes(p.age<=24?'prospect':p.age>=30?'veteran':'');
      const value=(specialist?1.15:1)*(.6+s.buildings.training*.20+s.staff*.08)*load*ageRate*(.65+(p.attributes?.workEthic??65)*.005);
      const amount=Math.min(Math.max(0,(p.potential??80)-p.ovr),value);
      if(category==='tactics')s.familiarity=Math.min(100,(s.familiarity??0)+value*2);
      else{
        if(category==='general')p.growth+=amount;
        else{
          p.specialization??={};
          for(const key of keys)p.specialization[key]=(p.specialization[key]??0)+amount*2;
        }
        refresh(p,s.mode);
      }
      trainingLoad(p,s,load,!preview);
    }
    report.players.push({id:p.id,name:p.name,pos:p.pos,before,after:snapshot(p,keys,s,category)});
  }
  report.familiarityAfter=s.familiarity??0;
  if(!preview && !report.players.length)throw Error('다음 경기 후 훈련할 수 있습니다.');
  return report;
}
