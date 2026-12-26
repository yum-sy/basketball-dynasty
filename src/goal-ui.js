import {opponentOptions,preview} from './data.js';
import {gameGoal} from './tower-goals.js';
import './goal-ui.css';

const number=(g,n)=>g.unit==='rate'?n+'%':g.unit==='gap' && n>0?'+'+n:String(n);
const tally=(g,t)=>t(g.ko,g.en)+' '+number(g,g.value)+'/'+number(g,g.target);

export function challengeLine(s,{rosterText:t,btn,link}){
  if(s.mode!=='legendary'||s.phase!=='regular')return '';
  const g=gameGoal(s), count=s.stamps??0;
  const hint=t(g.hintKo,g.hintEn)+' ›';
  const prep=['bench','oreb','reb'].includes(g.key)?btn('rotationPlan',hint,'compact'):link('tactics',hint);
  const message=count>=6?t('가득 참 · 보상 교체에 사용','Full · Spend on a reroll'):t('보상 교체 ◆3 · 타워 이월','Reroll ◆3 · Carries to tower');
  return `<div class="towerGoal gameObjective"><section>
    <b>${t('목표 · ','Goal · ')}${t(g.ko,g.en)} ${number(g,g.target)}${count<6?' ◆+1':''}</b>
    <small>${message} · ${count}/6</small>
  </section>${prep}</div>`;
}

export function liveGoal(s,m,{rosterText:t}){
  if(!m||s.mode!=='legendary'||s.phase!=='regular')return '';
  const g=gameGoal(s,m);
  return '<span class="goalLive'+(g.hit?' onPace':'')+'">'+tally(g,t)+'</span>';
}

export function rewardGoal(s,r,{rosterText:t,btn}){
  const g=r.goal;
  const status=g?(g.hit?'✓ ':'')+tally(g,t)+(g.earned?' ◆+1':''):
    r.tower?t('타워 '+(r.floor??s.floor)+'층','Tower '+(r.floor??s.floor)+'F'):'';
  const count=s.stamps??0;
  const action=count>=3 && r.canRefresh && !r.refreshed?
    btn('refreshOffers',t('보상 교체 ◆3','Reroll ◆3'),'compact'):'<small>'+ (r.refreshed?t("교체 완료","Rerolled"):'◆ '+count+'/6')+'</small>';
  return (status?'<span>'+status+'</span>':'')+action;
}

// Use the same pool and weighting as the draw. A very rare upgrade must not
// appear as valuable as a guaranteed one. Never sample or advance state.
export function recruitHint(s,choice,{rosterText:t}){
  if(!s.reward || s.roster.length<8 || (choice!=='draw' && !choice.endsWith('Draw')) || choice==='upgradeDraw')return '';
  const cutoff=[...s.roster].sort((a,b)=>b.ovr-a.ovr)[7].ovr;
  const owned=new Set(s.roster.map(p=>p.identityId));
  let chance=0;
  try{
    for(const {player,probability} of preview(opponentOptions(s.reward,choice))){
      if(player.ovr>cutoff && !owned.has(player.identityId))chance+=probability;
    }
  }catch{
    // Old saves may reference a theme with no candidates left in the archive.
    return '';
  }
  const pct=chance===0?'0':chance<.01?'<1':chance>=1-1e-9?'100':String(Math.min(99,Math.round(chance*100)));
  return ' · '+t('미보유 ','New ')+(Math.floor(cutoff)+1)+'+ OVR '+pct+'%';
}
