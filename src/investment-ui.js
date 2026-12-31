import {investmentPlan} from './finance.js';
import {economy} from '../data/economy.js';
import './investment.css';

export function investmentEffect(s,key,t){
  const labels={
    stadium:t('홈 입장료','Home gate')+' +'+economy.ticketFacility+' M',
    training:t('훈련 성공과 전술 숙련에 도움','Helps drills and tactic mastery'),
    medical:t('경기 후 피로·부상 회복 촉진','Faster fatigue and injury recovery'),
    head:t('훈련 성공과 전술 숙련에 도움','Helps drills and tactic mastery'),
    offense:t('우리 팀 슛 향상','Better shooting'),
    defense:t('상대 슛 억제','Shot defense')
  };
  const level=s.buildings[key]??s.coaches[key];
  return '<small class="investmentPerk">'+(level===10?t('최대 단계','Max level'):labels[key])+'</small>';
}

export function investmentBoard(s,t){
  const plan=investmentPlan(s);
  const pitches={
    stadium:t('경기장','Arena'),
    training:t('훈련 시설','Training'),
    medical:t('의료 시설','Medical'),
    head:t('감독 코칭','Head coach'),
    offense:t('공격 코치','Offense'),
    defense:t('수비 코치','Defense')
  };
  const title=plan.key?t('추천 · ','Pick · ')+pitches[plan.key]:plan.maxed?t('투자 완료','Fully upgraded'):t('현금 확보','Hold cash');
  let reason=plan.key?t('최저 레벨 우선','Build up low levels'):t('추가 투자 보류','Save for later');
  if(plan.maxed)reason=t('전체 최고 단계','All at max level');
  else if(plan.key==='stadium')reason=t('홈 '+plan.breakEven+'경기면 투자금 회수','Payback in '+plan.breakEven+' home games');
  else if(plan.key==='medical' && plan.injuries)reason=t('부상 '+plan.injuries+'명',plan.injuries+' injured');
  else if(['head','training'].includes(plan.key)&&plan.prospects)reason=t('유망주 '+plan.prospects+'명',plan.prospects+' prospects');
  const money=value=>Number(value.toFixed(2))+' M';
  const when=plan.games?t('정규 시즌 말 예상','Regular season estimate'):t('현재 잔액','Current cash');
  return '<section class="investmentPlan"><div><b>'+title+'</b><small>'+reason+'</small></div>'+
    '<div><small>'+when+'</small><b>'+money(plan.projected)+(plan.key?' → '+money(plan.after):'')+'</b></div>'+
    '<small>'+[plan.key?t('투자 전 → 후','Before → after'):'',plan.games?t('현 선수·팬 기준, 승리 수당 제외','Current roster and fans, no win bonuses'):''].filter(Boolean).join(' · ')+'</small></section>';
}
