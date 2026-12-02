import {teams,draw,drawCost,opponentBoost} from './data.js';
import {advanceBracket,assemble,beginPlayoffs,finishRound,generated,grant,poolFor,ranking,seedLeague,setOpponent,snapshot} from './league.js';
import {openMatch,possession} from './match.js';
import {clamp,luxuryTax,positions,random,rules,salaryFor,shuffle} from './rules.js';
export {luxuryTax,salaryFor,rules,ranking};
const check=(condition,message)=>{if(!condition)throw new Error(message);};
const findPlayer=(s,id)=>{const p=s.roster.find(x=>x.id===id);check(p,'선수를 선택하세요.');return p;};
const career=s=>check(s.mode==='career','커리어 전용 기능입니다.');
const payroll=s=>s.roster.reduce((n,p)=>n+(p.salary??0),0);
function refresh(p,mode){
  const base=p.baseAttributes??p.attributes??{};
  p.baseAttributes=base;
  p.attributes=Object.fromEntries(Object.entries(base).map(([key,val])=>[key,key==='potential'?val:
    clamp(Math.round((val+p.growth)*(1+rules.stars[p.stars])),1,mode==='career'?100:180)]));
  p.ovr=clamp(Math.round((p.baseOvr+p.growth)*(1+rules.stars[p.stars])),1,mode==='career'?100:180);}
function develop(p,amount,mode){p.growth+=amount;refresh(p,mode);}
const retirementRisk=p=>clamp((p.age-31)*.022+Math.max(0,p.age-36)*.075+(p.ovr<59?.035:0),.001,.96);
function achievement(s,id,coins){
  if(!s.achievements.includes(id)){s.achievements.push(id);if(s.mode==='career')s.coins+=coins;}
}
export function createGame(mode='career',team=teams[0],seed=Math.floor(Math.random()*4294967296),difficulty='Normal'){
  check(['career','legendary'].includes(mode)&&teams.includes(team),'게임 모드 또는 구단을 확인하세요.');
  const s={version:1,mode,team,season:2020,rng:seed>>>0,serial:0,phase:'regular',roster:[],match:null,lastMatch:null,
    history:[],seasons:[],records:{},retired:[],achievements:[],news:[],event:null,reward:null,pending:[],
    floor:0,trainingDay:0,tactics:{offense:'Pick and Roll',defense:'Man to Man'},aiTactics:{offense:'Motion Offense',defense:'Man to Man'}};
  if(mode==='career')Object.assign(s,{difficulty,coins:rules.openingCoins,money:rules.openingMoney,facility:1,staff:1,
    buildings:{stadium:1,training:1,medical:1},coaches:{head:1,offense:1,defense:1},fans:35,crisisDay:null,positiveDays:0,day:0});
  else{
    const initial=assemble(s,team);
    s.roster=initial.map((p,i)=>{const target=[77,69,68,68,67,63,62,61,60,56,55,54][i];return generated(s,p.pos,target);});
  }
  seedLeague(s);setOpponent(s);return s;
}
function emergency(s){
  career(s);check(s.roster.length<12,'선수단이 가득 찼습니다.');
  const missing=positions.find(pos=>!s.roster.some(p=>p.pos===pos));
  const p=generated(s,missing??positions[s.roster.length%5],44+Math.floor(random(s)*7),true);
  p.salary=.5;s.roster.push(p);
}
function startMatch(s){
  check(!s.match&&!s.pending.length&&!s.reward,'이전 경기 또는 영입 결과를 먼저 처리하세요.');
  check(['regular','playoffs','tower'].includes(s.phase),'시즌 전환이 필요합니다.');
  if(s.mode==='career')while(s.roster.length<5)emergency(s);
  const team=s.opponent;
  const target=s.aiStrength[team]+(s.phase==='tower'?s.floor*.55:0);
  const opponents=assemble(s,team,s.mode==='legendary'?s.opponentYear:Math.min(s.season,2020),target);
  if(s.mode==='career'&&s.season>2020){
    // Regenerate the same franchise roster across the season, independent of match RNG.
    s.aiRosters??={};
    if(!s.aiRosters[team])s.aiRosters[team]=opponents;
  }
  const scouting=s.mode==='career'&&['Hard','Legendary','Dynamic'].includes(s.difficulty);
  const chosen=s.aiRosters?.[team]??opponents;
  s.aiTactics={offense:scouting&&chosen.filter(p=>p.pos==='C')[0]?.ovr>75?'Post Up':rules.offense[Math.floor(random(s)*rules.offense.length)],
    defense:scouting && s.tactics.offense==='Five Out'?'3-2 Zone':rules.defense[Math.floor(random(s)*rules.defense.length)]};
  s.match=openMatch(s,chosen);
}
function financialClock(s,days){
  s.day+=days;
  if(s.money<0){s.crisisDay??=s.day;s.positiveDays=0;}
  else if(s.crisisDay!==null && (s.positiveDays+=days)>=90){s.crisisDay=null;s.positiveDays=0;}
  if(s.crisisDay!==null && s.day-s.crisisDay>=730){s.phase='ended';s.reason='bankruptcy';s.opponent=null;}
}
function stats(s,m){
  for(const row of Object.values(m.box[0])){
    const player=findPlayer(s,row.id), key=player.identityId;
    const totals=s.records[key]??={name:player.name,games:0,pts:0,reb:0,ast:0,high:0};
    if(!row.seconds)continue;
    totals.games++;totals.pts+=row.pts;totals.reb+=row.reb;totals.ast+=row.ast;totals.high=Math.max(totals.high,row.pts);
  }
}
function settle(s){
  const m=s.match,won=m.score[0]>m.score[1],opponent=s.opponent;
  s.lastMatch=m;s.match=null;s.trainingDay++;
  stats(s,m);
  s.history.push({season:s.season,phase:s.phase,opponent,score:[...m.score],won,quarter:m.quarter});
  for(const p of s.roster){
    const medical=s.buildings?.medical??1,mins=m.box[0][p.id].seconds/60;
    p.fatigue=clamp(Math.round(p.fatigue+mins*.52-12-medical*.4),0,100);
    if(p.injury>0)p.injury=Math.max(0,p.injury-1);
    else if(mins>0 && random(s)<(.003+p.fatigue*.00013)/(1+medical*.1))p.injury=1+Math.floor(random(s)*5);
    if(!p.injury&&p.age<29&&random(s)<mins/180)develop(p,.3,s.mode);
  }
  if(s.phase==='regular'){
    s.games++;if(won)s.wins++;else s.losses++;
    finishRound(s,m.score);
    if(won)achievement(s,'첫 승리',3);
    if(s.mode==='career'){
      const income=(s.home?3.1+s.buildings.stadium*.45:1.7)+s.fans*.022+(won?.65:0),annual=payroll(s);
      s.money+=income-(annual+luxuryTax(annual))/29;
      s.fans=clamp(s.fans+(won?2:-1),0,100);
      if(s.games===15||s.games===29)grant(s);
      if(!s.event && s.games%4===0)s.event={kind:s.games%8?'sponsor':'camp'};
      if(s.games===29)beginPlayoffs(s);
      financialClock(s,10);
    }else s.reward={won,team:opponent,boost:won?opponentBoost({team:opponent,year:s.opponentYear},()=>random(s)):null,year:s.opponentYear};
  }else if(s.phase==='playoffs'){
    advanceBracket(s,won);s.money+=won?3:1;
    if(s.champion===s.team)achievement(s,'리그 우승',20);
    financialClock(s,2);
  }else if(s.phase==='tower'){
    if(!won||s.floor===15){s.phase='ended';s.reason=won?'clear':'towerLoss';if(won)achievement(s,'타워 정복',0);}
    else {s.floor++;s.reward={won:true,tower:true,team:opponent};}
  }
  if(!s.reward)setOpponent(s);
}
function drawPlayers(s,o){
  career(s);check(!s.pending.length,'남은 영입 결과를 처리하세요.');
  const count=o.count??1, machine=o.machine??o.type??'general';
  check(['general','enhanced','franchise','special'].includes(machine),'가챠 종류를 확인하세요.');
  check([1,10].includes(count),'1회 또는 10회를 선택하세요.');
  const opts={machine,team:o.team??s.team,filters:o.filters??[]};
  if(machine==='special'){
    check(s.achievements.includes('리그 우승'),'리그 우승 업적을 달성하세요.');
    opts.pool=poolFor(s.team).filter(p=>p.awards?.includes('allStar')||p.legendary);
  }
  const cost=drawCost(opts,count);check(s.coins>=cost,'코인이 부족합니다.');
  const result=draw(opts,count,()=>random(s));
  check(result.length===count,'유효한 선수가 부족합니다.');
  s.coins-=cost;s.pending=result;
}
function sign(s,o){
  const index=o.index??0;check(Number.isInteger(index)&&index>=0&&index<s.pending.length,'영입 결과를 선택하세요.');
  const p=s.pending[index],owned=s.roster.find(x=>x.identityId===p.identityId),action=o.action??'sign';
  if(action==='sign'){
    check(!owned,'이미 같은 선수가 있습니다.');
    const years=o.years??1;check(Number.isInteger(years)&&years>=1&&years<=4,'계약 기간은 1~4시즌입니다.');
    const newcomer=snapshot(p,s,years);
    if(s.mode==='career')check(s.money>=newcomer.salary,'계약을 보장할 운영 자금이 부족합니다.');
    if(s.roster.length>=12){
      const release=findPlayer(s,o.releaseId);
      if(s.mode==='career')s.money-=release.salary*release.years*.5;
      s.roster.splice(s.roster.indexOf(release),1);
    }
    s.roster.push(newcomer);
  }else if(action==='star'){
    check(owned&&owned.stars<5,'강화할 수 없습니다.');
    owned.copies++;if(owned.copies>=owned.stars){owned.copies=0;owned.stars++;refresh(owned,s.mode);}
  }else if(action==='replace'){
    check(owned,'교체할 기존 선수가 없습니다.');
    const preserved={age:owned.age,fatigue:owned.fatigue,injury:owned.injury,growth:owned.growth,stars:owned.stars,copies:owned.copies,trainedAt:owned.trainedAt};
    if(s.mode==='career')Object.assign(preserved,{salary:owned.salary,years:owned.years});
    Object.assign(owned,snapshot(p,s),preserved,{baseAttributes:p.attributes});refresh(owned,s.mode);
  }else if(action==='exchange'){
    check(s.mode==='legendary','레전더리 시즌에서만 교환할 수 있습니다.');
    const value=rules.exchange.find(([min])=>p.ovr>=min)[1];develop(findPlayer(s,o.targetId??s.roster[0]?.id),value*.35,s.mode);
  }else check(action==='pass','선택을 확인하세요.');
  s.pending.splice(index,1);
}
function chooseReward(s,o){
  const reward=s.reward;check(reward,'선택할 보상이 없습니다.');
  if(reward.tower)check(o.choice==='recover','타워에서는 회복을 선택하세요.');
  else if(!reward.won)check(o.choice==='draw','패배 보상은 상대 구단 영입권입니다.');
  if(o.choice==='draw'){
    s.pending=draw({machine:'opponent',team:reward.team,boost:reward.boost,year:reward.year},1,()=>random(s));
  }else if(o.choice==='growth')develop(findPlayer(s,o.id??s.roster[0]?.id),3,s.mode);
  else if(o.choice==='recover')for(const p of s.roster){p.fatigue=Math.max(0,p.fatigue-36);p.injury=Math.max(0,p.injury-3);}
  else throw new Error('보상 종류를 확인하세요.');
  s.reward=null;
  if(s.games===82&&s.phase==='regular'){
    const rank=ranking(s).indexOf(s.team)+1;s.floor=rank===1?4:rank<=5?3:rank<=10?2:1;s.phase='tower';
  }
  setOpponent(s);
}
function newSeason(s){
  career(s);check(s.phase==='offseason'&&!s.pending.length,'시즌 종료 후 진행할 수 있습니다.');
  grant(s);
  s.seasons.push({season:s.season,wins:s.wins,losses:s.losses,champion:s.champion,rank:ranking(s).indexOf(s.team)+1,table:s.table});
  s.season++;s.phase='regular';s.champion=null;s.event=null;
  const survivors=[];
  for(const p of s.roster){
    p.age++;if(random(s)<retirementRisk(p)){s.retired.push({id:p.identityId,name:p.name,age:p.age,year:s.season,road:'retired'});continue;}
    if(--p.years<=0)continue;
    develop(p,p.age>31?-(p.age-30)*.36:p.age<26?1.2:0,s.mode);p.fatigue=0;p.injury=0;survivors.push(p);
  }
  s.roster=survivors;
  for(const team of teams.filter(t=>t!==s.team)){
    s.aiRosters??={};
    const prior=s.aiRosters[team]??assemble(s,team,2020,s.aiStrength[team]);
    // Clubs keep an affordable rotation, replace expiring veterans and draft by positional need.
    const sorted=[...prior].sort((a,b)=>a.salary-b.salary);let committed=0;
    s.aiRosters[team]=sorted.map(p=>{
      p.age++;p.years--;
      if(random(s)<retirementRisk(p)||committed+p.salary>rules.cap+15||(p.years<=0 && random(s)<.24)){
        const prospect=generated(s,p.pos,50+Math.floor(random(s)*26));prospect.team=team;prospect.years=3;committed+=prospect.salary;return prospect;
      }
      develop(p,p.age>31?-.8:p.age<26?1.5:0,'career');
      if(p.years<=0){p.salary=salaryFor(p.ovr);p.years=1+Math.floor(random(s)*4);}
      committed+=p.salary;return p;
    }).sort((a,b)=>b.ovr-a.ovr);
    s.aiStrength[team]=s.aiRosters[team].slice(0,8).reduce((n,p)=>n+p.ovr,0)/8;
  }
  if(s.season%4===0)for(const key of Object.keys(s.buildings))s.buildings[key]=Math.max(1,s.buildings[key]-1);
  seedLeague(s);setOpponent(s);financialClock(s,Math.max(0,365-(s.day%365)));
}
function inherit(s,id){
  check(s.mode==='legendary'&&s.phase==='ended','도전 종료 후 계승할 수 있습니다.');
  let carry=null;
  if(id){
    carry={...findPlayer(s,id)};carry.age+=s.reason==='clear'?7:2;
    carry.growth=(s.reason==='clear'?carry.growth*.95:0)-Math.max(0,carry.age-31)*.65;
    refresh(carry,s.mode);carry.fatigue=0;carry.injury=0;
    if(random(s)<retirementRisk(carry))carry=null;
  }
  const next=createGame('legendary',s.team,s.rng);
  next.serial=Math.max(s.serial,next.serial);
  if(carry){
    next.roster=next.roster.filter(p=>p.identityId!==carry.identityId);
    const index=next.roster.findIndex(p=>p.pos===carry.pos);next.roster.splice(Math.max(0,index),next.roster.length>=12?1:0,carry);
  }
  next.seasons=[...s.seasons,{result:s.reason,wins:s.wins,losses:s.losses,floor:s.floor}];return next;
}
export function command(state,type,o={}){
  // Preserve the caller’s checkpoint if validation or simulation fails.
  const s=structuredClone(state);
  if(type==='inherit')return inherit(s,o.id);
  check(s.phase!=='ended','이 도전은 종료되었습니다.');
  if(s.match)check(['step','skip','tactics','lineup','timeout'].includes(type),'경기 종료 후 이용하세요.');
  switch(type){
    case 'startMatch':startMatch(s);break;
    case 'skip':
    case 'step':{
      if(!s.match)startMatch(s);
      const count=type==='skip'?Infinity:(o.count??1);check(count===Infinity||Number.isInteger(count)&&count>0,'진행 수를 확인하세요.');
      for(let i=0;i<count&&!s.match.done;i++)possession(s,s.match);
      if(s.match.done)settle(s);
      break;
    }
    case 'timeout':{check(s.match&&s.match.timeouts[0]>0,'남은 타임아웃이 없습니다.');s.match.timeouts[0]--;s.match.dead=true;break;}
    case 'emergency':emergency(s);break;
    case 'draw':drawPlayers(s,o);break;
    case 'sign':sign(s,o);break;
    case 'reward':chooseReward(s,o);break;
    case 'tactics':{
      const attack=o.offense??s.tactics.offense, defense=o.defense??s.tactics.defense;
      check(rules.offense.includes(attack)&&rules.defense.includes(defense),'전술을 확인하세요.');
      s.tactics={...s.tactics,offense:attack,defense};if(o.focusId)s.tactics.focusId=findPlayer(s,o.focusId).id;
      for(const key of ['tempo','outside'])if(Number.isFinite(o[key]))s.tactics[key]=clamp(o[key],-1,1);
      break;
    }
    case 'lineup':{
      check(Array.isArray(o.ids)&&o.ids.length>=1&&new Set(o.ids).size===o.ids.length,'라인업을 확인하세요.');
      const selected=o.ids.map(id=>findPlayer(s,id));s.roster=[...selected,...s.roster.filter(p=>!o.ids.includes(p.id))];
      if(s.match)s.match.sides[0]=s.roster;
      break;
    }
    case 'train':{
      career(s);const p=findPlayer(s,o.id);check(!p.injury&&p.fatigue<=75&&p.trainedAt!==s.trainingDay,'다음 경기 후 훈련할 수 있습니다.');
      p.trainedAt=s.trainingDay;const limit=Math.max(p.ovr,p.potential??80);
      develop(p,Math.min(limit-p.ovr,.6+s.buildings.training*.20+s.staff*.08),s.mode);p.fatigue+=9;break;
    }
    case 'upgrade':{
      career(s);const key=({facility:'training',staff:'head'})[o.key]??o.key;
      const store=Object.hasOwn(s.buildings,key)?s.buildings:s.coaches;
      check(Object.hasOwn(store,key)&&store[key]<10,'업그레이드할 수 없습니다.');
      const price=store[key]*3;check(s.money>=price,'운영 자금이 부족합니다.');s.money-=price;store[key]++;
      s.facility=s.buildings.training;s.staff=s.coaches.head;break;
    }
    case 'renew':{
      career(s);const p=findPlayer(s,o.id);const years=o.years??2;check(Number.isInteger(years)&&years>=1&&years<=4&&p.years===1,'만료 예정 계약만 1~4시즌 연장할 수 있습니다.');
      // A renewal takes effect after the current season's salary has been settled.
      check(s.phase==='offseason','재계약은 오프시즌에 가능합니다.');p.salary=salaryFor(p.ovr);p.years=years+1;break;
    }
    case 'event':{
      career(s);check(s.event,'진행 중인 이벤트가 없습니다.');
      if(o.choice==='accept'){if(s.event.kind==='sponsor'){s.money+=4;s.fans=Math.max(0,s.fans-1);}else {check(s.money>=2,'운영 자금이 부족합니다.');s.money-=2;for(const p of s.roster)develop(p,.35,s.mode);}}
      else check(o.choice==='pass','이벤트 선택을 확인하세요.');
      s.event=null;break;
    }
    case 'nextSeason':newSeason(s);break;
    default:throw new Error('지원하지 않는 감독 명령입니다.');
  }
  return s;
}
