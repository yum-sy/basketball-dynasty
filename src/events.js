import {events} from '../data/events.js';
import {random,clamp} from './rules.js';

export function issueEvent(s){
  if(s.event)return;
  const day=s.history.length;
  if(day<(s.nextEvent??3))return;
  const eligible=events.filter(e=>(!e.when||e.when(s)) && !(s.recentEvents??[]).includes(e.kind));
  const e=eligible[Math.floor(random(s)*eligible.length)];
  if(!e)return;
  s.recentEvents=[...(s.recentEvents??[]),e.kind].slice(-3);
  s.nextEvent=day+3+Math.floor(random(s)*3);
  s.event={kind:e.kind,title:e.title,description:e.description,acceptLabel:e.acceptLabel};
}
export function resolveEvent(s,choice,develop){
  if(!s.event||!['accept','pass'].includes(choice))throw Error('이벤트 선택을 확인하세요.');
  if(choice==='accept'){
    const e=events.find(item=>item.kind===s.event.kind);
    if(!e)throw Error('이벤트를 확인할 수 없습니다.');
    if(e.money<0&&s.money < -e.money)throw Error('운영 자금이 부족합니다.');
    s.money+=e.money??0;s.coins+=e.coins??0;s.fans=clamp(s.fans+(e.fans??0),0,100);
    if(e.building)s.buildings[e.building]=Math.min(10,s.buildings[e.building]+1);
    s.facility=s.buildings.training;
    for(const p of s.roster.filter(p=>!e.young||p.age<=23)){
      if(e.growth)develop(p,e.growth,'career');
      if(e.fatigue)p.fatigue=clamp(p.fatigue+e.fatigue,0,100);
      if(e.morale)p.morale=clamp((p.morale??65)+e.morale,0,100);
      if(e.injury)p.injury=Math.max(0,p.injury+e.injury);
    }
  }
  s.news=[...(s.news??[]),[s.season,s.games,s.event.title??s.event.kind,choice==='accept'?'수락':'거절'].join(' · ')].slice(-30);
  s.event=null;
}
