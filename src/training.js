import {trainingBalance as balance} from '../data/training-balance.js';
import {intervalDays,recoverySession,trainingLoad} from './health.js';
import {clamp,random,rules} from './rules.js';
import {applySkillPoints,applyGeneralPoints,applyTrainingLoss,attributeCeiling,trainingPotential,trainingRoom} from './training-caps.js';

const positionDrills={PG:['passing','ballHandling','speed'],SG:['threePoint','midrange','offBallMovement'],SF:['driving','perimeterDefense','insideScoring'],PF:['postScoring','defensiveRebound','strength'],C:['interiorDefense','defensiveRebound','block']};
export const specialistDrills=balance.drills;
export function trainingRatings(p,category){
  return specialistDrills[category]??(category==='general'?(positionDrills[p.pos]??[]):[]);
}
const improvesRatings=category=>category==='general' || Object.hasOwn(specialistDrills,category);
// Odds are rounded before rolling, so the whole percentage shown is exact.
export function trainingChance(p,category,intensity='normal',state){
  if(!improvesRatings(category))return null;
  const keys=category==='general'?[]:trainingRatings(p,category);
  const room=trainingRoom(p,keys);
  if(room<=0)return 0;
  const trainable=keys.filter(key=>attributeCeiling(p,key)>p.attributes?.[key]);
  const rating=trainable.length?trainable.reduce((sum,key)=>sum+p.attributes[key],0)/trainable.length:p.ovr;
  const early=clamp((rating-1)/44,0,1);
  const developing=Math.max(0,rating-45),advanced=Math.max(0,rating-65);
  const fatigue=clamp(p.fatigue??0,0,balance.maxFatigue);
  const age=p.age??27;
  const specialty=Object.values(state?.coachProfiles??{}).includes(age<=24?'prospect':age>=30?'veteran':'');
  const ageFit=age<=24?1:age>=35?-2:age>=31?-1:0;
  const resources=((state?.buildings?.training??1)-1)*.30+((state?.staff??1)-1)*.15;
  const maxModifier=balance.chance.maxDevelopmentModifier;
  const development=clamp(ageFit+((p.attributes?.workEthic??65)-65)/20+resources+Number(specialty),-maxModifier,maxModifier);
  const headroom=1-.03*Math.max(0,5-room);
  if(intensity==='high'){
    const fresh=50-early-.25*developing-.30*advanced-.15*Math.max(0,rating-80);
    const percent=8+(fresh-8)*headroom*(1-fatigue/80);
    return Math.round(clamp(percent+development/2,balance.chance.highMin,balance.chance.highMax))/100;
  }
  const fresh=95-early-.65*developing-.30*advanced;
  const normal=50+(Math.max(50,fresh)-50)*headroom*(1-fatigue/180);
  return Math.round(clamp(normal+development,balance.chance.normalMin,balance.chance.normalMax))/100;
}
function groupPlan(p,keys){
  const eligibleKeys=keys.filter(key=>Number.isFinite(p.attributes?.[key]) && trainingRoom(p,[key])>0);
  const size=eligibleKeys.length;
  const widths=new Map();
  for(const [width,percent] of [[1,balance.groupPercent.one],[2,balance.groupPercent.two],[size,balance.groupPercent.all]]){
    const count=Math.min(width,size);
    widths.set(count,(widths.get(count)??0)+percent);
  }
  const distribution=Array.from(widths,([count,percent])=>({count,percent}));
  const meanCount=distribution.reduce((sum,bucket)=>sum+bucket.count*bucket.percent/100,0);
  return {eligibleKeys,distribution,inclusionChance:size?meanCount/size:0,selectedKeys:[]};
}
// A successful group session first draws a width, then distinct targets with
// equal probability. Deterministic widths and full coverage need no extra roll.
function drawSkillSubset(s,plan){
  const {eligibleKeys,distribution}=plan;
  let count=distribution[0].count;
  if(distribution.length>1){
    let roll=random(s)*100;
    for(const entry of distribution){
      count=entry.count;
      if(roll<entry.percent)break;
      roll-=entry.percent;
    }
  }
  if(count===eligibleKeys.length)return [...eligibleKeys];
  const pool=[...eligibleKeys],chosen=[];
  while(chosen.length<count){
    const slot=Math.floor(random(s)*pool.length);
    chosen.push(pool.splice(slot,1)[0]);
  }
  return chosen;
}
function growthRule(p,category,keys,intensity){
  const base=balance.points[intensity],potential=trainingPotential(p);
  const {minPotential,maxRating,minRoom}=balance.prospect;
  const targets=category==='general'?['ovr']:keys;
  const bonusKeys=targets.filter(key=>{
    const rating=key==='ovr'?p.ovr:p.attributes?.[key];
    const cap=key==='ovr'?potential:attributeCeiling(p,key);
    return potential>=minPotential && rating<=maxRating && cap-rating>=minRoom;
  });
  return {base,prospectExtra:base,bonusKeys};
}
export function trainingRestriction(p,s,category){
  if(p.trainedAt===s.trainingDay)return 'complete';
  if(category!=='recovery' && p.injury)return 'injured';
  if(category!=='recovery' && p.fatigue>balance.maxFatigue)return 'tired';
  if(improvesRatings(category) && trainingRoom(p,category==='general'?[]:trainingRatings(p,category))<=0)return 'capped';
  return '';
}
const masteryGoal=balance.masteryGoal;
function skillMastery(p,key,selected){
  const before=clamp(p.trainingMastery?.[key]??0,0,masteryGoal);
  const progressed=before<masteryGoal && selected;
  const after=before+Number(progressed);
  const earned=progressed && after===masteryGoal;
  let bonus=null;
  if(progressed){
    p.trainingMastery??={};
    p.trainingMastery[key]=after;
  }
  if(earned){
    const prior=p.attributes[key];
    applySkillPoints(p,{[key]:balance.masteryPoints});
    bonus=p.attributes[key]>prior?'skill':'fatigue';
  }
  return {before,after,goal:masteryGoal,earned,bonus};
}
// Near the overall ceiling, other gains can turn a third-success bonus into
// fatigue relief. Evaluate the legal draws on copies, without advancing RNG.
function milestoneForecast(p,plan,category,extras,points){
  const keys=plan.eligibleKeys;
  const nearing=keys.filter(key=>p.trainingMastery?.[key]===balance.masteryGoal-1);
  if(!nearing.length)return {};
  const values=Object.fromEntries(nearing.map(key=>[key,new Set()]));
  const widths=new Set(plan.distribution.map(entry=>entry.count));
  const related=extras.filter(key=>balance.related[category].includes(key));
  const common=extras.filter(key=>balance.common.includes(key));
  for(let mask=1;mask<2**keys.length;mask++){
    const selected=keys.filter((_,i)=>mask & (1<<i));
    if(!widths.has(selected.length) || !selected.some(key=>values[key]))continue;
    for(const first of [null,...related])for(const second of [null,...common]){
      if(first && first===second)continue;
      const copy={...p,specialization:{...p.specialization},trainingMastery:{...p.trainingMastery}};
      const budgets=Object.fromEntries(selected.map(key=>[key,points.base+(points.bonusKeys.includes(key)?points.prospectExtra:0)]));
      if(first)budgets[first]=1;
      if(second)budgets[second]=1;
      applySkillPoints(copy,budgets);
      for(const key of selected){
        if(!values[key])continue;
        skillMastery(copy,key,true);
        values[key].add(copy.attributes[key]);
      }
    }
  }
  return Object.fromEntries(nearing.map(key=>[key,[...values[key]].sort((a,b)=>a-b)]));
}
function snapshot(p,keys,s,category){
  return {
    potential:trainingPotential(p),caps:Object.fromEntries(keys.map(key=>[key,attributeCeiling(p,key)])),
    specialization:specialistDrills[category]?specialistDrills[category].reduce((sum,key)=>sum+(p.specialization?.[key]??0)*(1+(rules.stars[p.stars]??0)),0)/specialistDrills[category].length:null,
    ovr:p.ovr,growth:p.growth??0,condition:p.condition??100,fatigue:p.fatigue??0,stress:p.stress??20,
    injury:p.injury??0,injuryDays:p.health?.daysRemaining || (p.injury??0)*intervalDays(s),durability:p.health?.residualDurability??p.attributes?.durability??65,attributes:Object.fromEntries(keys.filter(k=>Number.isFinite(p.attributes?.[k])).map(k=>[k,p.attributes[k]]))
  };
}
// The planner shows gains conditional on success, without consuming either random roll.
export function trainingSession(s,{team=false,id,category='general',intensity='normal'},refresh,preview=false){
  const load=category==='tactics' && intensity==='high'?balance.tacticsHighLoad:balance.workload[intensity];
  if(!load || !['general','recovery','tactics',...Object.keys(specialistDrills)].includes(category))throw Error('훈련 설정을 확인하세요.');
  const selected=team?s.roster:s.roster.filter(p=>p.id===id);
  if(!team && !selected.length && !preview)throw Error('선수를 선택하세요.');
  const report={day:s.trainingDay,category,intensity,team,focusKey:null,players:[],familiarityBefore:s.familiarity??0,familiarityAfter:s.familiarity??0};
  for(const p of selected){
    const restriction=trainingRestriction(p,s,category);
    if(restriction)continue;
    const keys=trainingRatings(p,category);
    const extras=specialistDrills[category]
      ? [...new Set([...balance.related[category],...balance.common])].filter(k=>!keys.includes(k) && trainingRoom(p,[k])>0)
      : [];
    const receiptKeys=[...keys,...extras];
    const before=snapshot(p,receiptKeys,s,category);
    const chance=trainingChance(p,category,intensity,s);
    const groupDraw=Object.hasOwn(specialistDrills,category)?groupPlan(p,keys):null;
    const candidates=groupDraw?.eligibleKeys??keys;
    const points=chance===null?null:growthRule(p,category,candidates,intensity);
    const lossTargets=candidates.filter(key=>p.attributes?.[key]>1);
    const intenseDrill=chance!==null && intensity==='high';
    const criticalChance=intenseDrill && lossTargets.length
      ? Math.round(balance.critical.restedPercent+clamp(p.fatigue??0,0,balance.maxFatigue)*balance.critical.extraPercentPerFatigue)/100 : 0;
    if(preview && intenseDrill && groupDraw)groupDraw.milestoneRatings=milestoneForecast(p,groupDraw,category,extras,points);
    let outcome='complete',lossKey=null,masteries=null,setback=null;
    if(chance!==null){
      outcome='preview';
      if(!preview){
        const roll=random(s);
        outcome=roll<chance?'success':'failure';
        if(criticalChance && roll>=1-criticalChance){
          outcome='criticalFailure';
          // Divide the critical interval among target skills without another roll.
          const withinCritical=(roll-(1-criticalChance))/criticalChance*lossTargets.length;
          const target=Math.min(lossTargets.length-1,Math.floor(withinCritical));
          lossKey=lossTargets[target];
          // Split every target's own interval into the same severity proportions.
          let severity=withinCritical-target;
          const outcomes=balance.critical.outcomes;
          let selected=outcomes.at(-1);
          for(const entry of outcomes){
            if(severity<entry.share){selected=entry;break;}
            severity-=entry.share;
          }
          setback={kind:selected.kind,amount:selected.points};
        }
      }
    }
    p.trainedAt=s.trainingDay;
    if(category==='recovery')recoverySession(p,s);
    else{
      if(category==='tactics'){
        const ageRate=p.age<=21?1.5:p.age<=24?1.25:p.age<=27?1:p.age<=30?.7:p.age<=33?.4:p.age<=36?.15:.05;
        const specialist=Object.values(s.coachProfiles??{}).includes(p.age<=24?'prospect':p.age>=30?'veteran':'');
        const value=(specialist?1.15:1)*(.6+s.buildings.training*.20+s.staff*.08)*load*ageRate*(.65+(p.attributes?.workEthic??65)*.005);
        s.familiarity=Math.min(100,(s.familiarity??0)+value*2);
      }else if(outcome==='criticalFailure')setback.amount=applyTrainingLoss(p,lossKey,setback.amount);
      else if(outcome==='success' || preview){
        const budget=key=>points.base+(points.bonusKeys.includes(key)?points.prospectExtra:0);
        if(category==='general')applyGeneralPoints(p,budget('ovr'),refresh,s.mode);
        else{
          if(groupDraw && !preview)groupDraw.selectedKeys=drawSkillSubset(s,groupDraw);
          const targets=groupDraw && !preview?groupDraw.selectedKeys:candidates;
          const sideGains=preview?Object.fromEntries(extras.map(key=>[key,1])):{};
          if(groupDraw && !preview){
            for(const [pool,chance] of [[balance.related[category],balance.relatedChance],[balance.common,balance.commonChance]]){
              const available=extras.filter(k=>pool.includes(k) && !(k in sideGains));
              if(available.length && random(s)<chance)sideGains[available[Math.floor(random(s)*available.length)]]=1;
            }
            groupDraw.additionalKeys=Object.keys(sideGains);
          }
          applySkillPoints(p,{...Object.fromEntries(targets.map(key=>[key,budget(key)])),...sideGains});
        }
      }
      let relief=0;
      if(intenseDrill && groupDraw){
        masteries={};
        for(const key of candidates){
          const selected=preview || groupDraw.selectedKeys.includes(key);
          masteries[key]=skillMastery(p,key,selected);
          if(masteries[key].bonus==='fatigue')relief=balance.masteryFatigueRelief;
        }
      }
      trainingLoad(p,s,load,!preview,relief,setback?.kind==='strain');
    }
    report.players.push({id:p.id,name:p.name,pos:p.pos,chance,criticalChance,outcome,lossKey,setback,mastery:null,masteries,groupDraw,growthRule:points,before,after:snapshot(p,receiptKeys,s,category)});
  }
  report.familiarityAfter=s.familiarity??0;
  if(!preview && !report.players.length)throw Error('다음 경기 후 훈련할 수 있습니다.');
  return report;
}
