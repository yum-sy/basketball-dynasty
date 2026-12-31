import {priorPlay} from './run-advice.js';
import {inheritancePreview} from './game.js';
import {heirChoices,legacyMemory,runLeaders} from './legacy-memory.js';
import './legacy.css';

function duelLine(duel,{h,localize,teamLabel,seasonLabel}){
  const year=duel.year?seasonLabel(duel.year)+' ':'';
  return h(year+localize(teamLabel(duel.team))+' · '+duel.score.join('–'));
}
function insight(duel,{rosterText:t},plan=false){
  const stat=duel?.contrast;
  if(!stat)return '';
  if(stat.key==='forfeit')return stat.side===0?t('몰수패 · 벤치 보강','Forfeit · Add depth'):t('몰수승','Forfeit win');
  const map={
    bench:['벤치 득점','Bench PTS','벤치 득점원 확보','Find a bench scorer'],
    threeMade:['3점 성공','Threes','외곽 수비 보강','Guard the arc'],
    reb:['리바운드','Rebounds','리바운더 확보','Add rebounding'],
    ast:['어시스트','Assists','패스 전개 점검','Review ball movement'],
    tov:['턴오버','Turnovers','볼 핸들러 보강','Add a ball handler'],
    fta:['자유투 시도','FTA','파울 관리 점검','Review fouls']
  };
  const row=map[stat.key];
  if(!row)return '';
  return t(row[0],row[1])+' '+stat.values.join('–')+(plan?' · '+t(row[2],row[3]):'');
}
export function previousRun(s,ctx){
  if(s.mode!=='legendary'||s.phase==='ended'||s.match||s.pending.length||s.reward)return '';
  const last=s.seasons.at(-1),duel=last?.lastDuel;
  if(!duel)return '';
  const t=ctx.rosterText;
  const rematch=duel.team===s.opponent;
  if(!rematch && s.games!==0)return '';
  const heading=rematch?t('재대결','Rematch'):t('지난 도전','Last run');
  const line=[rematch?priorPlay(duel.rivalPlay,ctx):'',insight(duel,ctx,last.result!=='clear')].filter(Boolean).join(' · ');
  const carry=last.inheritance;
  const note=!rematch && carry?ctx.h(ctx.localize(carry.name))+t(carry.retired?' 은퇴':' 계승',carry.retired?' retired':' returns'):'';
  return '<aside class="legacyFlash"><b>'+heading+' · '+last.floor+'F</b> '+duelLine(duel,ctx)+
    (line||note?'<small>'+[line,note].filter(Boolean).join(' · ')+'</small>':'')+
    (s.games===0?t('5경기 후 철학 3개 + 지난 타워 복기 1개','Game 5 · 3 styles + 1 from tower film'):'')+'</aside>';
}
export function legacyRewardNote(s,ctx){
  if(s.mode!=='legendary'||s.phase!=='ended'||!s.reward)return '';
  const t=ctx.rosterText,clear=s.reason==='clear';
  const stat=insight(legacyMemory(s).lastDuel,ctx);
  const carry=clear?t('계승 1명 · 7년 후 성장분 95% 유지','One heir · +7 years · Keep 95% of growth'):
    t('영입·전수·훈련은 해당 선수를 계승해야 유지','Keep gains by carrying that player');
  return '<div class="legacyHint"><b>'+t('마지막 보상 1개','One final reward')+'</b>'+
    (stat?' · '+stat:'')+'<small>'+carry+'</small></div>';
}
function recommendation({player:p,next,kind},{btn,h,localize,rosterText:t}){
  const labels={reward:['마지막 보상','Final pick'],ready:['즉시 전력','Starter'],safe:['기대 전력','Value'],future:['미래 자원','Future']};
  const risk=Math.round(next.retirementRisk*1000)/10;
  return btn('pickHeir','<small>'+t(...labels[kind])+'</small><b>'+h(localize(p.name))+'</b>'+
    '<span>'+h(localize(p.pos))+' '+p.ovr+'→'+next.ovr+'</span>'+
    '<small>'+t('은퇴 ','Risk ')+risk+'%</small>','heirCard','data-id="'+h(p.id)+'" aria-pressed="false"');
}
export function legacyPanel(s,ctx){
  const {rosterText:t,btn,field,playerOptions,seasonBanner,h}=ctx;
  const duel=legacyMemory(s).lastDuel;
  const {longest,scorer,last}=runLeaders(s);
  const leader=(ko,en,row)=>row?'<div>'+t(ko,en)+' · '+h(ctx.localize(row.name))+' '+row.pts+t('점',' PTS')+'</div>':'';
  const signing=s.roster.filter(p=>p.joinedAtGame>0 && s.seasonRecords?.[p.identityId]?.pts)
    .map(p=>s.seasonRecords[p.identityId]).sort((a,b)=>b.pts-a.pts)[0];
  const improved=s.roster.filter(p=>p.ovr>p.runBase).sort((a,b)=>(b.ovr-b.runBase)-(a.ovr-a.runBase))[0];
  const leaders=leader('영입 선수 득점 1위','Top scoring recruit',signing)+
    (improved?'<div>'+t('최다 성장','Most improved')+' · '+h(ctx.localize(improved.name))+' '+improved.runBase+' → '+improved.ovr+'</div>':'')+
    leader('최종전','Last game',last)+leader('누적 득점','Run leader',scorer)+
    (longest?'<div>'+t('최장 '+longest+'연승','Best streak · '+longest+' wins')+'</div>':'');
  const clear=s.reason==='clear',story=duel?insight(duel,ctx,!clear):'';
  const identity=ctx.identities?.find(entry=>entry.id===s.identity?.id);
  const head=clear?t('★ 타워 정복','★ Tower cleared'):t('타워 '+s.floor+'층 탈락','Tower exit · Floor '+s.floor);
  const cards=heirChoices(s,inheritancePreview).map(row=>recommendation(row,ctx)).join('');
  const guide=clear?t('7년 후 · 성장분 95% 유지','+7 years · 95% growth retained'):
    t('2년 후 · 마지막 훈련·전수 외 성장 초기화','+2 years · Growth resets except final training or transfer');
  return '<section class="legacyPanel"><div class="legacyScore"><strong>'+head+'</strong> '+
    (identity?h(t(identity.ko,identity.en))+' '+s.identity.level:'')+
    (duel?'<b>'+duelLine(duel,ctx)+'</b>':'')+(story?'<small>'+story+'</small>':'')+'</div>'+
    '<div class="legacyGuide">'+t('다음 도전 팀 철학 후보 +1','Next run · One extra style option')+'<br>'+guide+'</div><div class="heirRow">'+cards+'</div>'+
    field(t('계승 선수','Carry over'), 'inheritId','<option value="">'+t('계승 없이 도전','Start without a player')+'</option>'+playerOptions())+
    '<div id="inheritNote" aria-live="polite"></div>'+
    btn('inherit',t('새 도전 시작 →','Start next run →'),'primary')+
    '<details><summary>'+t('이번 도전의 기록','Run highlights')+' · '+s.wins+'–'+s.losses+'</summary>'+
    leaders+seasonBanner(s,ctx)+'</details></section>';
}
