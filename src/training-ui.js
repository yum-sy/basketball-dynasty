import {getLanguage,localize} from './i18n.js';
import {trainingBalance} from '../data/training-balance.js';
import {attrNames} from './ko.js';
import {previewTraining} from './game.js';
import {specialistDrills,trainingRatings,trainingRestriction} from './training.js';
import {trainingPotential,attributeCeiling} from './training-caps.js';
import {ratingMeter,ratingLegend,inspectRating} from './rating-meter.js';
import './training-ui.css';

const text=(ko,en)=>getLanguage()==='ko'?ko:en;
const types={
  general:['종합 훈련','General'],scoring:['마무리','Finishing'],shooting:['득점 · 슈팅','Scoring · shooting'],handling:['핸들링 · 돌파','Handling · drives'],playmaking:['플레이메이킹','Playmaking'],
  defense:['수비','Defense'],rebounding:['골밑 · 리바운드','Paint · rebounding'],physical:['체력 · 운동능력','Athletic conditioning'],tactics:['전술 숙련','Tactics'],recovery:['회복','Recovery']
};
const loads={low:['낮게','Low'],normal:['일반','Normal'],high:['고강도','High']};
const reasons={complete:['오늘 훈련 완료','Trained today'],injured:['부상 · 회복 훈련 가능','Injured · recovery only'],tired:['피로 누적 · 회복 훈련 가능','Fatigued · recovery only'],capped:['이 훈련의 성장 한계에 도달했습니다.','Growth cap reached for this drill.']};
const availability={complete:['완료','Trained'],injured:['부상','Injured'],tired:['피로','Fatigued'],capped:['한계 도달','At cap']};
const labels=choices=>Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,text(...v)]));
const draft={category:'shooting',intensity:'normal',trainingScope:'individual',trainingPlayer:'',trainingResultPlayer:'',showReport:false};

export function updateTraining(field,value){
  if(field==='trainingPlan'){
    if(draft.showReport){draft.trainingPlayer='';draft.intensity='normal';}
    draft.showReport=false;
  }
  else if(field==='trainingReport'){draft.showReport=true;draft.trainingResultPlayer='';}
  else if(Object.hasOwn(draft,field)){
    if(((field==='trainingPlayer' && draft.trainingScope==='individual')||field==='trainingScope') && value!==draft[field])draft.intensity='normal';
    draft[field]=value;
  }
}
export function completedTraining(){
  draft.trainingResultPlayer='';
  draft.showReport=true;
}
export function renderTraining(state,{h,num,select,field,btn,panel}){
  const playerSelect=(label,id,players,selected,drill)=>field(label,id,select(players.map(p=>p.id),selected,Object.fromEntries(players.map(p=>{
    const restriction=drill && trainingRestriction(p,state,drill);
    const suffix=restriction?text(...availability[restriction]):localize(p.pos);
    return [p.id,localize(p.name)+' · '+suffix];
  }))));
  const latest=state.lastTraining;
  const result=draft.showReport && !!latest?.players?.length;
  const team=draft.trainingScope==='team';
  if(!state.roster.length && !result)return panel(text('선수 훈련','Training'),'<p>'+text('영입한 선수를 선택해 훈련할 수 있습니다.','Recruit a player to start training.')+'</p>','trainingBoard');
  const athlete=state.roster.find(p=>p.id===draft.trainingPlayer)??state.roster.find(p=>!trainingRestriction(p,state,draft.category))??state.roster[0];
  if(athlete)draft.trainingPlayer=athlete.id;
  const report=result?latest:previewTraining(state,{category:draft.category,intensity:draft.intensity,id:athlete.id,team});
  const row=result?(report.players.find(p=>p.id===draft.trainingResultPlayer)??report.players[0]):report.players.find(p=>p.id===athlete.id);
  const category=report.category, recovery=category==='recovery';
  const tabs=latest?.players?.length?'<div class="trainingTabs">'+
    btn('trainingPlan',text('훈련 계획','Plan'),'',`aria-pressed="${!result}"`)+btn('trainingReport',text('최근 결과','Last result'),'',`aria-pressed="${!!result}"`)+'</div>':'';
  const teamResults=result && report.team && !recovery && category!=='tactics';
  let pager='';
  if(teamResults){
    const groups={great:[],success:[],setback:[]};
    for(const player of report.players){
      if(player.outcome==='criticalFailure'){groups.setback.push(player);continue;}
      const gains=Object.entries(player.after.attributes??{}).map(([key,v])=>v-player.before.attributes?.[key]).filter(n=>n>0);
      if(!gains.length && !(player.after.ovr>player.before.ovr))continue;
      const great=gains.length>=2 || gains.some(n=>n>=3);
      groups[great?'great':'success'].push(player);
    }
    const failed=report.players.filter(p=>p.outcome==='failure').length;
    const unchanged=report.players.length-Object.values(groups).flat().length;
    const captions={great:text('대성공','Great success'),success:text('성공','Success'),setback:text('대실패','Critical setback')};
    const sections=Object.entries(groups).filter(([,players])=>players.length).map(([kind,players])=>
      '<section class="teamOutcome '+kind+'"><h3>'+captions[kind]+' · '+players.length+'</h3><div>'+
      players.map(p=>btn('trainingResultPlayer',h(localize(p.name)),'','data-id="'+h(p.id)+'"')).join('')+'</div></section>').join('');
    const summary=text('참가 '+report.players.length+'명 · 변화 없음 '+unchanged+'명 (실패 '+failed+'명)',
      report.players.length+' trained · '+unchanged+' unchanged ('+failed+' failed)');
    const changed=Object.values(groups).flat();
    const index=changed.indexOf(row);
    const arrow=(offset,title)=>btn('trainingResultPlayer',offset<0?'◀':'▶','',
      'aria-label="'+title+'" data-id="'+h(changed[(index+offset+changed.length)%changed.length]?.id)+'"');
    if(!draft.trainingResultPlayer||index<0)return panel(text('팀 훈련 결과','Team training results'),tabs+'<strong>'+text(...types[category])+' · '+text(...loads[report.intensity])+'</strong><p class="trainingReceipt">'+summary+'</p><div class="teamOutcomeList">'+sections+'</div>','trainingBoard');
    pager='<div class="trainingPager">'+btn('trainingReport',text('‹ 팀 결과','‹ Results'))+
      (changed.length>1?arrow(-1,text('이전 선수','Previous player')):'<span></span>')+
      '<b>'+h(localize(row.name))+'</b>'+(changed.length>1?arrow(1,text('다음 선수','Next player')):'')+'</div>';
  }
  let controls='';
  if(result){
    controls='<div class="trainingReceipt"><strong>'+text(...types[category])+(report.focusKey?' · '+h(localize(attrNames[report.focusKey])):'')+'</strong> · '+
      (recovery?'':text(...loads[report.intensity])+' · ')+text('완료 '+report.players.length+'명',report.players.length+' completed')+'</div>'+
      (teamResults?pager:playerSelect(text('훈련한 선수','Trained player'),'trainingResultPlayer',report.players,row.id));
  }else{
    const categoryOptions='<optgroup label="'+text('능력치 훈련','Skill training')+'">'+select(Object.keys(types).filter(key=>Object.hasOwn(specialistDrills,key)),category,labels(types))+'</optgroup>'+
      '<optgroup label="'+text('팀 준비·회복','Preparation & recovery')+'">'+select(['tactics','recovery'],category,labels(types))+'</optgroup>';
    controls='<div class="trainingSelectors">'+
      playerSelect(team?text('선수별 예상','Player preview'):text('선수','Player'),'trainingPlayer',state.roster,athlete.id,category)+
      field(text('대상','Scope'),'trainingScope',select(['individual','team'],draft.trainingScope,{individual:text('개인','Individual'),team:text('선수단','Team')}))+
      field(text('훈련 종류','Drill'),'category',categoryOptions)+
      (recovery?'':field(text('훈련 강도','Intensity'),'intensity',select(["normal","high"],draft.intensity,labels(loads))))+'</div>';
  }
  let drillGuide='';
  if(!result && Object.hasOwn(specialistDrills,category)){
    const primary=specialistDrills[category];
    const related=[...new Set([...trainingBalance.related[category],...trainingBalance.common])].filter(key=>!primary.includes(key));
    const names=keys=>keys.map(key=>h(localize(attrNames[key]))).join(' · ');
    const extra=related.length-2;
    const joint=extra>0?'<details><summary>'+names(related.slice(0,2))+' · '+text('외 '+extra+'개','+'+extra+' more')+'</summary>'+names(related.slice(2))+'</details>':names(related);
    drillGuide='<dl class="drillGuide"><dt>'+text('주요 성장','Primary')+'</dt><dd>'+names(primary)+'</dd><dt>'+
      text('동반 성장','Related')+'</dt><dd>'+joint+'</dd></dl>';
  }
  const before=row?.before??athlete,after=row?.after??before;
  const statDrill=!recovery && category!=='tactics';
  const restriction=result?'':trainingRestriction(athlete,state,category);
  // Reported caps and odds describe this session, even after a player changes teams.
  const potential=before.potential??(!result?trainingPotential(athlete):undefined);
  const capFor=key=>before.caps?.[key]??(!result?attributeCeiling(athlete,key):undefined);
  const chance=row?.chance;
  const hasChance=Number.isFinite(chance);
  const outcomeLabel={success:text('성장 성공','Growth succeeded'),failure:text('성장 실패 · 능력치 ±0','Failed · no rating change'),criticalFailure:text('훈련 대실패','Critical setback')};
  const outcome=result && Object.hasOwn(outcomeLabel,row?.outcome)?outcomeLabel[row.outcome]:'';
  const capCaption=Number.isFinite(potential)?'<span>'+text('종합 한계','OVR cap')+' <b>'+num(potential)+'</b></span>':'';
  const lost=row?.lossKey;
  const setback=row?.setback;
  const setbacks={
    mechanics:text('자세 교정','Mechanics setback'),
    confidence:category==='shooting'?text('슈팅 감각 난조','Shooting slump'):text('감각 난조','Loss of touch'),
    strain:text('경미한 부상','Minor strain')
  };
  const lossCaption=result && row?.outcome==='criticalFailure' && Number.isFinite(before.attributes?.[lost]) && Number.isFinite(after.attributes?.[lost])
    ? '<b class="trainingLoss">'+(setback?h(setbacks[setback.kind]??'')+' · ':'')+
      h(localize(attrNames[lost]??lost))+' '+num(before.attributes[lost])+' → '+num(after.attributes[lost])+
      ' (−'+num(before.attributes[lost]-after.attributes[lost])+')'+
      (setback?.kind==='strain'?' · '+text('치료 '+num(after.injuryDays)+'일',num(after.injuryDays)+' recovery days'):'')+'</b>':'';
  const masteries=row?.masteries;
  const goal=trainingBalance.masteryGoal;
  const awards=Object.entries(masteries??{}).filter(([,m])=>m.earned);
  let badge='';
  if(report.intensity==='high' && statDrill){
    if(result){
      const oldAward=row?.mastery?.earned && report.focusKey?[[report.focusKey,row.mastery]]:[];
      const earned=awards.length?awards:oldAward;
      if(earned.length){
        const reward=earned.map(([key,m])=>h(localize(attrNames[key]??key))+(m.bonus==='skill'?' +1':'')).join(' · ');
        const relief=earned.some(([,m])=>m.bonus==='fatigue')?' · '+text('피로 −4','fatigue −4'):'';
        badge='<p class="trainingMastery" data-earned="true"><b>'+text('숙련 달성','Skill mastered')+'</b> · '+reward+relief+'</p>';
      }
    }
  }
  const events=trainingBalance.critical.outcomes;
  const losses=events.map(event=>event.points);
  const lossRange=num(Math.min(...losses))+'–'+num(Math.max(...losses));
  const hasRelief=r=>r.mastery?.bonus==='fatigue' || Object.values(r.masteries??{}).some(m=>m.bonus==='fatigue');
  const compareLoads=!result && hasChance && draft.intensity==='high';
  let status=capCaption || outcome?
    '<div class="trainingOdds" data-outcome="'+h(row?.outcome??'')+'">'+
    (outcome?'<strong role="status">'+outcome+'</strong>':'')+lossCaption+capCaption+'</div>':'';
  if(!result && hasChance){
    const cue=(kind,symbol,label)=>'<span class="outcomeCue '+kind+'"><i aria-hidden="true">'+symbol+'</i>'+label+'</span>';
    status='<div class="trainingOdds outcomeCues" data-outcome="preview">'+
      cue('gain','↑',compareLoads?text('성공 시 큰 성장','Big gains'):text('성장 가능','Possible gain'))+
      cue('flat','—',text('성장 없이 끝날 수 있음','May gain nothing'))+
      (row.criticalChance>0?cue('setback','!',text('대실패 · 하락','Setback · loss')):'')+'</div>';
  }
  const group=row?.groupDraw;
  const variableGrowth=group && !result && group.inclusionChance<1;
  const comparison=(label,a,b,lowerBetter=false,cap,variable=false,mastery=null,skill=null)=>{
    const delta=b-a;
    const change=!row || Math.abs(delta)<.005?'—':(delta>0?'+':'')+num(delta);
    const previewSkill=!result && group && skill;
    const eligible=previewSkill && group.eligibleKeys.includes(skill);
    const losses=eligible && row.criticalChance>0 && a>1
      ? [...new Set(events.map(e=>Math.max(1,a-e.points)))].sort((x,y)=>x-y):[];
    const gains=eligible?(group.milestoneRatings?.[skill]??[b]).filter(n=>n>a):[];
    const meter=showCaps && Number.isFinite(cap)?ratingMeter(result?b:a,cap,previewSkill?{gains,losses}:null,result?a:null):'';
    const targets=previewSkill?[...losses,a,...gains]:null;
    const meterRow=meter?'<tr class="skillTrack"><td colspan="5">'+meter+'</td></tr>':'';
    const range=variable && delta>0;
    const forecast=targets?targets.map(num).join(' / '):range?num(a)+'–'+num(b):num(b);
    const progress=mastery?'<small class="skillMastery">'+text('숙련 ','Mastery ')+num(result?mastery.after:mastery.before)+'/'+num(mastery.goal??goal)+'</small>':'';
    const related=result && group?.additionalKeys?.includes(skill)?'<small class="relatedGain">'+text('동반 성장','Related gain')+'</small>':'';
    if(meter){
      const values=text('현재 ','Current ')+num(result?b:a)+' · '+text('한계 ','Cap ')+num(cap)+
        (result?(' · '+text('훈련 전 ','Before ')+num(a)):targets?' · '+text('가능한 값 ','Possible ')+forecast:'');
      const changeTag=result && delta?'<b class="ratingChange">'+change+'</b>':'';
      const atCap=skill && (result?b:a)>=cap?'<small class="trainLimit">'+text('한계','MAX')+'</small>':'';
      return '<tr><td colspan="5">'+inspectRating(h(label)+atCap+related+progress,meter,values,changeTag)+'</td></tr>';
    }
    return '<tr><th scope="row">'+h(label)+related+progress+'</th><td>'+num(a)+'</td><td>'+(row?forecast:'—')+'</td><td class="'+(change==='—'?'':(lowerBetter?delta<0:delta>0)?'trainBenefit':'trainCost')+'">'+(targets?targets.map(n=>n>a?'+'+num(n-a):num(n-a)).join(' / '):range?'0…'+change:change)+'</td>'+
      (showCaps?'<td class="trainingCap">'+(Number.isFinite(cap)?num(cap):'')+'</td>':'')+'</tr>'+meterRow;
  };
  const ratingKeys=result && group && row.outcome==='success'?[...group.selectedKeys,...(group.additionalKeys??[])]:
    result && row?.outcome==='criticalFailure' && lost?[lost]:
    result && row?.outcome==='failure' && group?Object.keys(before.attributes).filter(k=>specialistDrills[category]?.includes(k)):
    group && !result?trainingRatings(athlete,category):row?Object.keys(before.attributes):trainingRatings(athlete,category);
  const showCaps=statDrill && (Number.isFinite(potential)||ratingKeys.some(key=>Number.isFinite(capFor(key))));
  const overall=comparison(text('종합','OVR'),before.ovr,after.ovr,false,potential,variableGrowth);
  const skillsFirst=group || report.focusKey;
  const growth=skillsFirst?[]:[overall];
  for(const key of ratingKeys){
    if(Number.isFinite(before.attributes?.[key]))growth.push(comparison(localize(attrNames[key]),before.attributes[key],after.attributes[key],false,capFor(key),variableGrowth,masteries?.[key]??(report.focusKey===key?row?.mastery:null),key));
  }
  if(skillsFirst)growth.push(overall);
  const totals=[];
  if(row){
    if(category==='general')totals.push(comparison(text('누적 성장','Growth'),before.growth,after.growth));
    if(Number.isFinite(before.specialization))totals.push(comparison(text('분야 평균 성장','Avg. skill growth'),before.specialization,after.specialization,false,undefined,variableGrowth));
    if(category==='tactics')totals.push(comparison(text('팀 전술 숙련','Team familiarity'),report.familiarityBefore,report.familiarityAfter));
  }
  const load=[
    comparison(text('컨디션','Condition'),before.condition??100,after.condition??100),
    comparison(text('피로','Fatigue'),before.fatigue,after.fatigue,true),
    comparison(text('스트레스','Stress'),before.stress??20,after.stress??20,true)
  ];
  if(row){
    if(recovery || after.injury || before.injury)load.push(comparison(text('부상 결장 경기','Games injured'),before.injury,after.injury,true));
    if(Number.isFinite(before.injuryDays) && (before.injuryDays>0 || after.injuryDays>0))load.push(comparison(text('남은 치료일','Recovery days'),before.injuryDays,after.injuryDays,true));
    if(Number.isFinite(before.durability) && before.durability!==after.durability)load.push(comparison(text('잔여 내구도','Durability reserve'),before.durability,after.durability));
  }
  const rule=row?.growthRule;
  let breakdown='';
  if(rule && (!result || row.outcome==='success')){
    const key=report.focusKey??(category==='general'?'ovr':null);
    const parts=[text('기본 +','Base +')+num(rule.base)];
    if(rule.bonusKeys.length){
      const targets=key?'':rule.bonusKeys.map(k=>h(localize(attrNames[k]??k))).join(', ')+' ';
      parts.push(targets+text('유망주 +','prospect +')+num(rule.prospectExtra));
    }
    if(row.mastery?.bonus==='skill')parts.push(text('숙련 +1','mastery +1'));
    const delta=key==='ovr'?after.ovr-before.ovr:key?after.attributes[key]-before.attributes[key]:null;
    const targetCap=key==='ovr'?potential:key?capFor(key):null;
    const endRating=key==='ovr'?after.ovr:key?after.attributes[key]:null;
    if(key && endRating===targetCap && delta<rule.base+(rule.bonusKeys.includes(key)?rule.prospectExtra:0)){
      parts.push(text('한계 적용','at cap'));
    }
    if(rule.base%1!==0)parts.push(text('분수 성장 누적','fractional progress carries'));
    const prefix=result?text('실제','Actual'):text('성공 시','On success');
    const headline=delta===null?prefix:prefix+' +'+num(delta);
    const selected=group?.selectedKeys??[];
    const summarize=key=>h(localize(attrNames[key]??key))+' +'+num(after.attributes[key]-before.attributes[key]);
    const brief=group?result
      ? '<b>'+text('성장 대상','Selected skills')+'</b> · '+selected.map(summarize).join(' · ')+(group.additionalKeys?.length?' · '+text('동반 성장','Additional gains')+' · '+group.additionalKeys.map(summarize).join(' · '):'')
      : '<b>'+text('성장 후보','Possible gains')+'</b> · '+text('기본 +','Base +')+num(rule.base)+(rule.bonusKeys.length?' · '+text('유망주 +','prospect +')+num(rule.prospectExtra):'')
      : '<b>'+headline+'</b> · '+parts.join(' · ');
    if(result)breakdown='<span class="trainingGrowthRule">'+brief+'</span>';
    else{
      const {minPotential,maxRating,minRoom}=trainingBalance.prospect;
      const criteria=text(`잠재력 ${minPotential} 이상, 대상 수치 ${maxRating} 이하, 남은 성장 여지 ${minRoom} 이상이면 유망주 보너스를 받습니다.`,
        `The prospect bonus requires potential of ${minPotential}+, a target rating of ${maxRating} or less and at least ${minRoom} points of room.`);
      const severity=compareLoads && row.criticalChance>0?events.map(event=>
        h(setbacks[event.kind])+' (−'+num(event.points)+')').join(' · '):'';
      const targets=group && rule.bonusKeys.length?'<p>'+text('유망주 보너스','Prospect bonus')+' · '+rule.bonusKeys.map(k=>h(localize(attrNames[k]??k))).join(', ')+'</p>':'';
      const details=targets+criteria+(severity?'<p>'+text('대실패 발생 시 ','When a setback occurs, ')+severity+
        '. '+text('능력치 최저 1.','Ratings stop at 1.')+'</p>':'');
      breakdown='<details class="trainingGrowthRule"><summary>'+brief+'</summary><div>'+details+'</div></details>';
    }
  }
  const section=label=>'<tr class="trainingGroup"><th colspan="'+(showCaps?5:4)+'">'+label+'</th></tr>';
  const header='<thead><tr><th>'+text('항목','Metric')+'</th><th>'+text('훈련 전','Before')+'</th><th>'+
    (result?text('훈련 후','After'):text('예상','Forecast'))+'</th><th>'+text('변화','Change')+'</th>'+(showCaps?'<th>'+text('한계','Cap')+'</th>':'')+'</tr></thead>';
  const workload='<table class="trainingCompare">'+header+'<tbody>'+totals.join('')+load.join('')+'</tbody></table>';
  const table=showCaps?'<table class="trainingCompare"><tbody>'+growth.join('')+'</tbody></table>'+
    '<details class="trainingMore"><summary>'+text('훈련 상세','Training details')+'</summary>'+
    (result && group?'':breakdown)+workload+'</details>':
    '<table class="trainingCompare">'+header+'<tbody>'+(breakdown?section(breakdown):'')+growth.join('')+totals.join('')+load.join('')+'</tbody></table>';
  let notes='',actions='';
  if(!result){
    const count=report.players.length;
    if(restriction)notes+='<p>'+text(...reasons[restriction])+'</p>';
    const injuryRisk=!recovery && draft.intensity==='high' && report.players.some(r=>r.after.fatigue+(hasRelief(r)?4:0)>55);
    const setbackRisk=report.players.some(r=>r.criticalChance>0);
    if(setbackRisk && report.players.some(r=>r.criticalChance*100>trainingBalance.critical.restedPercent)){
      notes+='<p>'+text('피로 누적으로 대실패 위험 상승','Fatigue raises setback risk')+'</p>';
    }
    if(injuryRisk)notes+='<p>'+text('훈련 후 피로 55 초과 · 부상 위험','Fatigue above 55 after training · injury risk')+'</p>';
    if(count){
      const chips=[text('훈련 1회','1 session')];
      if(row){
        const fatigue=row.after.fatigue+(hasRelief(row)?4:0);
        chips.push(text('피로 ','Fatigue ')+num(row.before.fatigue)+' → '+num(fatigue));
      }
      if(setbackRisk)chips.push(text('대실패 −','Setback −')+lossRange+text(' · 부상 가능',' · injury possible'));
      notes+='<div class="trainingAttemptCost">'+chips.map(label=>'<span>'+label+'</span>').join('')+'</div>';
    }
    if(state.match)notes+='<p>'+text('경기 종료 후 훈련할 수 있습니다.','Training opens after the game.')+'</p>';
    actions=btn(team?'teamtrain':'train',team?text('팀 훈련','Train team')+' · '+count+'/'+state.roster.length:text('개인 훈련','Train player'),'primary',
      'data-id="'+h(athlete.id)+'" '+(!count || state.match || state.phase==='ended'?'disabled':''));
  }
  return panel(text('선수 훈련','Training'),tabs+controls+drillGuide+status+badge+(showCaps?ratingLegend(!result && !!group,compareLoads && row.criticalChance>0):'')+'<div class="trainingReadout">'+table+'</div><div class="trainingFoot">'+notes+actions+'</div>','trainingBoard');
}
