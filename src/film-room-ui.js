import {towerFilm} from './tower-film.js';
import {planName} from './dynasty.js';
import {towerStory} from './tower-story.js';
import {filmOptions,lossStreak,readFilm,winner} from './film-room.js';
import {callReport} from './call-report.js';
import {tacticLabels} from './ko.js';
import {localize} from './i18n.js';
import './film-room.css';

const label=tactic=>localize(tacticLabels[tactic]??tactic);
const quarter=(q,t)=>q>4?t('연장 ','OT ')+(q-4):t(q+'Q','Q'+q);
function evidence(r,t){
  return {
    shooting:t('우리 3점슛 '+r.value+'개',r.value+' threes made'),
    inside:t('골밑 득점 '+r.value+'회',r.value+' inside baskets'),
    press:t('우리 스틸 '+r.value+'개',r.value+' steals'),
    arc:t('상대 3점슛 '+r.value+'개',r.value+' threes allowed'),
    errors:t('우리 실책 '+r.value+'회',r.value+' turnovers'),
    cold:t('우리 3점 ','Our 3PT ')+r.makes+'/'+r.value,
    rim:t('골밑 허용 '+r.value+'개',r.value+' inside baskets allowed'),
    score:t('득실 차 ','Margin ')+(r.delta>0?'+':'')+r.delta
  }[r.key];
}
function summary(r,t){
  return quarter(r.q,t)+' '+r.a+'–'+r.b+' · '+evidence(r,t);
}
function headline(m,r,t){
  const e=winner(m);
  if(e)return localize(e.name)+' · '+(e.clock===0?t('버저비터','At the buzzer'):t(e.clock+'초 전 결승점',e.clock+'s winner'));
  if(r.won&&r.low<0)return t(-r.low+'점 열세 극복','Erased '+(-r.low)+'-pt deficit')+' · '+quarter(r.q,t)+' '+r.a+'–'+r.b;
  if(!r.won&&r.peak>0)return t(r.peak+'점 리드 놓침','Lost '+r.peak+'-pt lead')+' · '+quarter(r.q,t)+' '+r.a+'–'+r.b;
  return summary(r,t);
}
function trialResult(m,t){
  const trial=m.filmTrial;
  if(!trial)return '';
  const e=m.events.find(e=>e.side===trial.side);
  if(e?.court?.playCall!==trial.tactic)return t('첫 작전 미실행','Opening call not used');
  const report=callReport(e,m.sides,t);
  return t('첫 작전 · ','Opener · ')+label(trial.tactic)+' → '+report.result;
}
function switchReview(s,report,t,h,btn){
  if(!report)return '';
  const {plan,answer,covered,other}=report;
  const m=s.lastMatch;
  const year=m.rivalYear??s.history.at(-1)?.opponentYear;
  const story=towerStory({phase:'tower',opponent:m.opponent,opponentYear:year},t,false);
  const split=(name,row)=>'<div><span>'+h(name)+'</span><b>'+row.stops+'/'+row.total+'</b></div>';
  const rows=(covered.total?split(label(answer),covered):'')+
    (other.total?split(other.scheme?label(other.scheme):covered.total?t('다른 수비','Other defenses'):t('우리 수비','Our defense'),other):'');
  const season=year?year+'–'+String(year+1).slice(-2):'';
  return '<aside class="switchReview"><small>'+h([season,localize(m.opponent),story].filter(Boolean).join(' · '))+'</small>'+
    '<strong>'+h(planName(plan,t))+'<small>'+t('시작 수비별 저지','Stops by initial defense')+'</small></strong>'+rows+
    (!covered.total?'<small>'+t('다음 맞대결 추천 · ','Next time try ')+h(label(answer))+'</small>':'')+
    btn('replaySwitch',t('▶ 전술 전환 다시 보기','▶ Replay the switches'),'compact')+'</aside>';
}
export function filmLink(s,t,h,office=false){
  const r=readFilm(s.lastMatch);
  if(!r || s.match || s.history.at(-1)?.season!==s.season)return '';
  const streak=lossStreak(s);
  const plan=s.filmPlan && filmOptions(s).includes(s.filmPlan.tactic)?s.filmPlan.tactic:null;
  if(office&&!plan&&streak<3)return '';
  const report=!office&&towerFilm(s);
  const pivot=report&&!winner(s.lastMatch)?planName(report.plan,t)+t(' · 저지 ',' · Stops ')+report.stops+'/'+report.total:'';
  const copy=office?(plan?t('첫 작전 예약 · ','Opening call · ')+label(plan):t(streak+'연패 · 다시 짜는 첫 작전',streak+' losses · Rethink the opener')):pivot||headline(s.lastMatch,r,t);
  return '<button class="filmLink" data-act="filmRoom" aria-haspopup="dialog"><span>'+h(copy)+'</span><b>'+t(office?'작전판 ›':'분석 ›',office?'Plan ›':'Film ›')+'</b></button>';
}
export function filmContent(s,t,h,btn,style=''){
  const m=s.lastMatch,r=readFilm(m);
  if(!r)return '';
  const streak=lossStreak(s);
  const actions=filmOptions(s);
  const current=s.filmPlan?.tactic;
  const trial=trialResult(m,t);
  const lead=headline(m,r,t);
  const review=switchReview(s,towerFilm(s),t,h,btn);
  const lastThree=streak>=3?s.history.slice(-3).map(g=>g.score.join('–')).join(' / '):'';
  const probe=m.filmTrial?.streak;
  const [us,them]=m.periods[0];
  const check=probe?t('반등 목표 '+(us>=them?'달성':'미달')+' · 1Q '+us+'–'+them,
    (us>=them?'Goal met':'Goal missed')+' · Q1 '+us+'–'+them):'';
  const options=actions.map(tactic=>btn('filmPlan',h(label(tactic))+'<small>'+h(tip(tactic,t))+'</small>','',
    'data-tactic="'+h(tactic)+'" aria-pressed="'+(tactic===current)+'"')).join('');
  const board=m.periods.map(([a,b],i)=>'<span class="'+(i+1===r.q?'swing':'')+'"><small>'+quarter(i+1,t)+'</small><strong>'+a+'</strong>'+b+'</span>').join('');
  return '<section class="filmReview"><div class="filmPeriods">'+board+'</div>'+review+
    (style?'<p class="trialRecord">'+h(style)+'</p>':'')+'<h3>'+h(summary(r,t))+'</h3>'+
    (lead!==summary(r,t)?'<p>'+h(lead)+'</p>':'')+
    (check?'<p>'+h(check)+'</p>':'')+
    (trial?'<p class="trialRecord">'+h(trial)+'</p>':'')+
    (actions.length?'<h3>'+(streak>=3?t(streak+'연패 · ',streak+' losses · '):'')+
    (r.side?t('다음 경기 첫 수비','Next game · first defense'):t('다음 경기 첫 공격','Next game · first offense'))+'</h3>'+
    (lastThree?'<p class="trialRecord">'+h(lastThree)+'<br>'+t('반등 목표 · 1쿼터 동점 이상','Bounce back · Finish Q1 tied or ahead')+'</p>':'')+
    '<p>'+(review?t('한 번만 실행 후 기본 전술 복귀','One play, then back to base.'):t('한 번 실행한 뒤 기존 전술로 돌아갑니다.','One possession, then back to your game plan.'))+'</p>'+
    '<div class="filmChoices">'+options+'</div>'+btn('filmPlan',current?t('예약 취소','Cancel opening call'):t('기본 전술 유지','Keep current plan'),'compact'):'')+'</section>';
}
function tip(tactic,t){
  return {
    'Five Out':t('외곽 공간 확보','Space the floor'),
    'Full Court Press':t('실책 유도 · 체력 소모','Force errors · costs energy'),
    'Double Team':t('두 명이 볼 압박','Trap the ball'),
    '3-2 Zone':t('외곽 압박 · 골밑 주의','Guard arc · watch inside'),
    'Switch Defense':t('스크린 수비 교대','Switch on screens'),
    'Motion Offense':t('패스 후 컷인','Pass and cut'),
    'Pick and Roll':t('스크린 뒤 골밑 공략','Screen and roll inside'),
    'Post Up':t('빅맨에게 골밑 기회','Feed the big inside'),
    '2-3 Zone':t('골밑 보호 · 외곽 위험','Pack paint · watch arc'),
    'Drop Coverage':t('빅맨이 골밑 보호','Keep a big at the rim')
  }[tactic];
}
