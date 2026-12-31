import {shotHint,priorPlay} from './run-advice.js';
import {weakestRole} from './office-insights.js';
import {opponentOptions,preview} from './data.js';
import {gameGoal,spotlight,refreshCost} from './tower-goals.js';
import './goal-ui.css';

const number=(g,n)=>g.unit==='rate'?n+'%':g.unit==='gap' && n>0?'+'+n:String(n);
const tally=(g,t)=>t(g.ko,g.en)+' '+number(g,g.value)+'/'+number(g,g.target);

export function challengeLine(s,ctx){
  const {rosterText:t,btn,link,localize,h}=ctx;
  if(s.mode!=='legendary'||s.phase!=='regular')return '';
  const g=gameGoal(s), count=s.stamps??0;
  const shooter=shotHint(s,g.key);
  const hint=(shooter?t('전술','Tactics'):t(g.hintKo,g.hintEn))+' ›';
  const action=g.key==='two'?t('컷인 노리기','Cut inside'):t('오픈 3점 노리기','Find an open 3');
  const tip=shooter?'<small class="finishRead">'+h(localize(shooter.name))+' · '+action+'</small>':'';
  const last=s.history.findLast(row=>row.opponent===s.opponent&&row.phase==='regular');
  const prior=last&&!last.won?priorPlay(last.rivalPlay,ctx):'';
  const rival=prior?'<small class="rivalRead">'+t('지난 패배 · ','Last loss · ')+last.opponentYear+' · '+prior+'</small>':'';

  const gain=Math.min(g.stamps??1,6-count);
  const prep=spotlight(s)?btn('spotlight',g.spotlight?t('도전 중 ↺','Active ↺'):t('★ 도전','★ Challenge'),'compact spotlightBtn'):['bench','oreb','reb'].includes(g.key)?btn('rotationPlan',hint,'compact'):link('tactics',hint);
  const message=s.games<5&&!count&&!g.spotlight?t('달성하면 보상 교체에 쓸 ◆ 획득','Earn ◆ to reroll rewards'):g.spotlight?t('후보 추가 또는 보상 교체','Extra pick or reroll'):count>=6?t('가챠 후보 추가 ◆4','Extra candidate ◆4'):t('보상 교체 ◆3 · 타워 이월','Reroll ◆3 · Carries to tower');
  return `<div class="towerGoal gameObjective"><section>
    <b>${g.spotlight?t('승리 + ','Win + '):t('보너스 · ','Bonus · ')}${shooter?t(g.ko,g.key==='two'?'2PT%':'3PT%'):t(g.ko,g.en)} ${number(g,g.target)}${gain>0?' ◆+'+gain:''}</b>
    ${tip}${rival}<small>${message} · ${count}/6</small>
  </section>${prep}</div>`;
}

export function liveGoal(s,m,{rosterText:t}){
  if(!m||s.mode!=='legendary'||s.phase!=='regular')return '';
  const g=gameGoal(s,m);
  return '<span class="goalLive'+(g.hit?' onPace':'')+'">'+t(g.ko,g.en)+' '+number(g,g.value)+' · '+t('보너스 ','Bonus ')+number(g,g.target)+'</span>';
}

export function rewardGoal(s,r,{rosterText:t,btn}){
  const g=r.goal;
  const status=g?(g.spotlight?(g.hit?'★ ✓ ':'★ × '):g.hit?'✓ ':'')+tally(g,t)+(g.revenge?' ⚑':'')+(g.earned?' ◆+'+(g.gain??1):''):
    r.tower?t('타워 '+(r.floor??s.floor)+'층','Tower '+(r.floor??s.floor)+'F'):'';
  const count=s.stamps??0;
  const action=count>=refreshCost(r) && r.canRefresh && !r.refreshed?
    btn('refreshOffers',refreshCost(r)?t('보상 교체 ◆3','Reroll ◆3'):t('무료 교체','Free reroll'),'compact'):'<small>'+ (r.refreshed?t("교체 완료","Rerolled"):'◆ '+count+'/6')+'</small>';
  return (status?'<span>'+status+'</span>':'')+action;
}

// Use the same pool and weighting as the draw. A very rare upgrade must not
// appear as valuable as a guaranteed one. Never sample or advance state.
export function recruitHint(s,choice,{rosterText:t}){
  if(!s.reward || s.roster.length<8 || (choice!=='draw' && !choice.endsWith('Draw')) || choice==='upgradeDraw')return '';
  const cutoff=[...s.roster].sort((a,b)=>b.ovr-a.ovr)[7].ovr;
  const owned=new Set(s.roster.map(p=>p.identityId));
  const need=weakestRole(s.roster);
  let chance=0,depth=0;
  try{
    for(const {player,probability} of preview(opponentOptions(s.reward,choice))){
      if(owned.has(player.identityId))continue;
      if(player.ovr>cutoff)chance+=probability;
      if(need && player.pos===need)depth+=probability;
    }
  }catch{
    // Old saves may reference a theme with no candidates left in the archive.
    return '';
  }
  const pct=chance=>chance===0?'0':chance<.01?'<1':chance>=1-1e-9?'100':String(Math.min(99,Math.round(chance*100)));
  const role=' · '+t('취약 ','Need ')+need+' '+pct(depth)+'%';
  if(choice!=='draw')return ' · '+t('미보유 ','New ')+(Math.floor(cutoff)+1)+'+ '+pct(chance)+'%'+role;
  return ' · '+t('1회 미보유 ','Per pick · New ')+(Math.floor(cutoff)+1)+'+ OVR '+pct(chance)+'%'+role;
}
