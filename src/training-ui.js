import {getLanguage,localize} from './i18n.js';
import {attrNames} from './ko.js';
import {previewTraining} from './game.js';
import {trainingRatings,trainingRestriction} from './training.js';
import {trainingPotential,attributeCeiling} from './training-caps.js';
import './training-ui.css';

const text=(ko,en)=>getLanguage()==='ko'?ko:en;
const types={
  general:['종합 훈련','General'],shooting:['슈팅','Shooting'],scoring:['득점','Scoring'],playmaking:['플레이메이킹','Playmaking'],
  defense:['수비','Defense'],physical:['신체','Physical'],tactics:['전술 숙련','Tactics'],recovery:['회복','Recovery']
};
const loads={low:['낮게','Low'],normal:['보통','Normal'],high:['높게','High']};
const reasons={complete:['오늘 훈련 완료','Trained today'],injured:['부상 · 회복 훈련 가능','Injured · recovery only'],tired:['피로 누적 · 회복 훈련 가능','Fatigued · recovery only'],capped:['이 훈련의 성장 한계에 도달했습니다.','Growth cap reached for this drill.']};
const labels=choices=>Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,text(...v)]));
const draft={category:'general',intensity:'normal',trainingScope:'individual',trainingPlayer:'',trainingResultPlayer:'',showReport:false};

export function updateTraining(field,value){
  if(field==='trainingPlan')draft.showReport=false;
  else if(field==='trainingReport')draft.showReport=true;
  else if(Object.hasOwn(draft,field))draft[field]=value;
}
export function completedTraining(){
  draft.trainingResultPlayer=draft.trainingPlayer;
  draft.showReport=true;
}
export function renderTraining(state,{h,num,select,field,btn,panel}){
  const playerSelect=(label,id,players,selected)=>field(label,id,select(players.map(p=>p.id),selected,Object.fromEntries(players.map(p=>[p.id,localize(p.name)+' · '+localize(p.pos)]))));
  const latest=state.lastTraining;
  const result=draft.showReport && !!latest?.players?.length;
  const team=draft.trainingScope==='team';
  if(!state.roster.length && !result)return panel(text('선수 훈련','Training'),'<p>'+text('영입한 선수를 선택해 훈련할 수 있습니다.','Recruit a player to start training.')+'</p>','trainingBoard');
  const athlete=state.roster.find(p=>p.id===draft.trainingPlayer)??state.roster[0];
  if(athlete)draft.trainingPlayer=athlete.id;
  const report=result?latest:previewTraining(state,{category:draft.category,intensity:draft.intensity,id:athlete.id,team});
  const row=result?(report.players.find(p=>p.id===draft.trainingResultPlayer)??report.players[0]):report.players.find(p=>p.id===athlete.id);
  const category=report.category, recovery=category==='recovery';
  const tabs=latest?.players?.length?'<div class="trainingTabs">'+
    btn('trainingPlan',text('훈련 계획','Plan'),'',`aria-pressed="${!result}"`)+btn('trainingReport',text('최근 결과','Last result'),'',`aria-pressed="${!!result}"`)+'</div>':'';
  let controls='';
  if(result){
    controls='<div class="trainingReceipt"><strong>'+text(...types[category])+'</strong> · '+
      (recovery?'':text(...loads[report.intensity])+' · ')+text('완료 '+report.players.length+'명',report.players.length+' completed')+'</div>'+
      playerSelect(text('훈련한 선수','Trained player'),'trainingResultPlayer',report.players,row.id);
  }else{
    controls='<div class="trainingSelectors">'+
      field(text('대상','Scope'),'trainingScope',select(['individual','team'],draft.trainingScope,{individual:text('개인','Individual'),team:text('선수단','Team')}))+
      playerSelect(team?text('선수별 예상','Player preview'):text('선수','Player'),'trainingPlayer',state.roster,athlete.id)+
      field(text('훈련 종류','Drill'),'category',select(Object.keys(types),category,labels(types)))+
      (recovery?'':field(text('훈련 강도','Intensity'),'intensity',select(Object.keys(loads),draft.intensity,labels(loads))))+'</div>';
  }
  const before=row?.before??athlete,after=row?.after??before;
  const statDrill=!recovery && category!=='tactics';
  const restriction=result?'':trainingRestriction(athlete,state,category);
  // Reported caps and odds describe this session, even after a player changes teams.
  const potential=before.potential??(!result?trainingPotential(athlete):undefined);
  const capFor=key=>before.caps?.[key]??(!result?attributeCeiling(athlete,key):undefined);
  const chance=row?.chance;
  const hasChance=Number.isFinite(chance);
  const outcomeLabel={success:text('성장 성공','Growth succeeded'),failure:text('성장 실패','Growth failed')};
  const outcome=result && Object.hasOwn(outcomeLabel,row?.outcome)?outcomeLabel[row.outcome]:'';
  const capCaption=Number.isFinite(potential)?'<span>'+text('종합 한계','OVR cap')+' <b>'+num(potential)+'</b></span>':'';
  const chanceCaption=hasChance?'<span>'+text('성공률','Success chance')+' <b>'+num(chance*100)+'%</b></span>':'';
  const status=capCaption || chanceCaption || outcome?
    '<div class="trainingOdds" data-outcome="'+h(row?.outcome??'')+'">'+
    (outcome?'<strong role="status">'+outcome+'</strong>':'')+chanceCaption+capCaption+'</div>':'';
  const comparison=(label,a,b,lowerBetter=false,cap)=>{
    const delta=b-a;
    const change=!row || Math.abs(delta)<.005?'—':(delta>0?'+':'')+num(delta);
    return '<tr><th scope="row">'+h(label)+'</th><td>'+num(a)+'</td><td>'+(row?num(b):'—')+'</td><td class="'+(change==='—'?'':(lowerBetter?delta<0:delta>0)?'trainBenefit':'trainCost')+'">'+change+'</td>'+
      (showCaps?'<td class="trainingCap">'+(Number.isFinite(cap)?num(cap):'')+'</td>':'')+'</tr>';
  };
  const ratingKeys=row?Object.keys(before.attributes):trainingRatings(athlete,category);
  const showCaps=statDrill && (Number.isFinite(potential)||ratingKeys.some(key=>Number.isFinite(capFor(key))));
  const growth=[comparison(text('종합','OVR'),before.ovr,after.ovr,false,potential)];
  for(const key of ratingKeys){
    if(Number.isFinite(before.attributes?.[key]))growth.push(comparison(localize(attrNames[key]),before.attributes[key],after.attributes[key],false,capFor(key)));
  }
  if(row){
    if(category==='general')growth.push(comparison(text('누적 성장','Growth'),before.growth,after.growth));
    if(Number.isFinite(before.specialization))growth.push(comparison(text('분야 평균 성장','Avg. skill growth'),before.specialization,after.specialization));
    if(category==='tactics')growth.push(comparison(text('팀 전술 숙련','Team familiarity'),report.familiarityBefore,report.familiarityAfter));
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
  const section=label=>'<tr class="trainingGroup"><th colspan="'+(showCaps?5:4)+'">'+label+'</th></tr>';
  const split=hasChance && !result;
  const table='<table class="trainingCompare"><thead><tr><th>'+text('항목','Metric')+'</th><th>'+text('훈련 전','Before')+'</th><th>'+
    (result?text('훈련 후','After'):text('예상','Forecast'))+'</th><th>'+text('변화','Change')+'</th>'+(showCaps?'<th>'+text('한계','Cap')+'</th>':'')+'</tr></thead><tbody>'+
    (split?section(text('성공 시 성장','Growth on success')):'')+growth.join('')+
    (split?section(text('시도 시 부담','Workload per attempt')):'')+load.join('')+'</tbody></table>';
  let notes='',actions='';
  if(!result){
    const count=report.players.length;
    if(restriction)notes+='<p>'+text(...reasons[restriction])+'</p>';
    if(!recovery && draft.intensity==='high' && report.players.some(r=>r.after.fatigue>55))notes+='<p>'+text('훈련 후 피로가 55를 넘는 선수는 경미한 부상을 입을 수 있습니다.','Players finishing above 55 fatigue risk a minor injury.')+'</p>';
    if(statDrill && count){
      const fatigue=row?num(row.after.fatigue-row.before.fatigue):null;
      notes+='<p class="trainingAttemptCost">'+(fatigue===null?'':text('피로 +','Fatigue +')+fatigue+' · ')+
        text('성공·실패 모두 훈련 기회 1회 소모','One session is spent whether growth succeeds or fails.')+'</p>';
    }else if(count)notes+='<p>'+text('참가 선수마다 다음 경기까지 훈련 기회 1회 사용','Uses one session per participant until the next game')+'</p>';
    if(state.match)notes+='<p>'+text('경기 종료 후 훈련할 수 있습니다.','Training opens after the game.')+'</p>';
    actions=btn(team?'teamtrain':'train',team?text('팀 훈련','Train team')+' · '+count+'/'+state.roster.length:text('개인 훈련','Train player'),'primary',
      'data-id="'+h(athlete.id)+'" '+(!count || state.match || state.phase==='ended'?'disabled':''));
  }
  return panel(text('선수 훈련','Training'),tabs+controls+status+'<div class="trainingReadout">'+table+'</div><div class="trainingFoot">'+notes+actions+'</div>','trainingBoard');
}
