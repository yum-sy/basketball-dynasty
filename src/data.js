import {legendOdds,legendaryPool} from './legend-rosters.js';
import profile from './profile.js';
import {clubNames} from '../data/original-names.js';
import {generateHistory} from '../data/original-history.js';
import { attributes, positions, teams, positionWeights, gachaBalance as balance } from '../data/balance.js';
export { attributes, positions, teams };
const groups = [[0,6],[6,9],[9,13],[13,15],[15,19],[19,20]];
export function overall(attrs, pos) {
  const weighted=groups.reduce((sum,[start,end],i) => {
    const group=attributes.slice(start,end).reduce((n,k) => n + attrs[k],0);
    return sum + group*(12/(end-start))*positionWeights[pos][i];
  },0);
  return Math.round(weighted/1200);
}
const styleTests = {
  scorer:a=>a.insideScoring>=80, shooter:a=>a.threePoint>=78, slasher:a=>a.driving>=77,
  playmaker:a=>a.passing>=77, post:a=>a.postScoring>=78, defender:a=>a.perimeterDefense>=78,
  rim:a=>a.block>=78, rebounder:a=>a.defensiveRebound>=78, twoWay:a=>a.insideScoring>=75&&a.perimeterDefense>=75,
  stretch:a=>a.threePoint>=75&&a.defensiveRebound>=75, sixth:a=>a.insideScoring>=72&&a.stamina<75,
  allRound:a=>[a.passing,a.insideScoring,a.defensiveRebound,a.perimeterDefense].every(n=>n>=72)
};
const labels = {
  scorer:'득점원',shooter:'3점 슈터',slasher:'슬래셔',playmaker:'플레이메이커',post:'포스트 스코어러',
  defender:'수비 전문가',rim:'림 프로텍터',rebounder:'리바운더',twoWay:'투웨이',stretch:'스트레치 빅맨',sixth:'식스맨형',allRound:'올라운더',
  allStar:'올스타',allNBA:'올 리그 팀',scoringLeader:'득점왕',reboundLeader:'리바운드왕',assistLeader:'어시스트왕',stealLeader:'스틸왕',blockLeader:'블록왕',
  rookie:'신인왕',sixthAward:'식스맨상',improved:'기량발전상',allDefense:'올 디펜시브',dpoy:'올해의 수비수',finalsMVP:'파이널 MVP',mvp:'정규시즌 MVP',hof:'명예의 전당'
};
function originalLeague() {
  const result=[];
  for (const [teamIndex, team] of teams.entries()) {
    for (let slot=0;slot<15;slot++) {
      const n=teamIndex*15+slot, pos=positions[slot%5], identityId='orig-'+n;
      const name=clubNames[team][slot].en;
      const peak=58+(n*17%32), height=179+4*(slot%5)+n%13;
      const awards=[];
      const specialties=[
        ['passing','ballHandling','speed','basketballIQ'],['threePoint','midrange','offBallMovement','freeThrow'],
        ['driving','insideScoring','perimeterDefense','steal'],['postScoring','strength','offensiveRebound','vertical'],
        ['block','interiorDefense','defensiveRebound','strength']
      ];
      const natural=specialties[slot%5], secondary=specialties[(teamIndex+slot*3)%5];
      for (const [v,version] of ['ROOKIE','STANDARD','PRIME','VETERAN'].entries()) {
        const year=2020+[0,3,6,11][v]-(n%4===0?6:n%4===1?3:n%4===2?11:0);
        const age=20+[0,3,6,11][v]+n%3;
        const attrs=Object.fromEntries(attributes.map((key,i)=>{
          const variation=((n*7+i*13)%17)-8;
          const fit=(natural.includes(key)?7:-2)+(secondary.includes(key)?3:0);
          return [key,Math.max(30,Math.min(99,peak+[-9,-3,2,-5][v]+variation+fit))];
        }));
        attrs.potential=Math.min(99,Math.max(peak+3,attrs.insideScoring));
        const ovr=overall(attrs,pos);
        result.push({id:identityId+'-'+year,identityId,name,team,pos,ovr,version,age,year,attributes:attrs,
          height,potential:attrs.potential,styles:Object.keys(styleTests).filter(k=>styleTests[k](attrs)),awards,
          secondaryPositions:n%3===0?[positions[(slot%5+(slot%5===4?-1:1))]]:[],legendary:false,passive:null,provenance:'GENERATED',baseWeight:Math.exp(-(peak-60)/19)});
      }
    }
  }
  return result;
}
export const players=profile?.players??originalLeague();
export const profileName=profile?'historical':'original';
export const franchiseSeasons=profile?.franchiseSeasons??generateHistory(players);
// Shot frequency and game-only traits are separate from performance ratings.
function summarizeStyle(player) {
  const a=player.attributes, stats=player.stats??{};
  const per=(numerator,denominator,fallback)=>denominator>0&&numerator!=null?Math.min(1,numerator/denominator):fallback;
  const n=(value)=>Math.max(0,Math.min(1,value));
  const perimeter=['PG','SG','SF'].includes(player.pos);
  const seasonAge=player.age??26;
  const usage=per(stats.fga,stats.mp?stats.mp*.7:0,(a.insideScoring*.6+a.passing*.4)/100);
  const tendencies={
    usage,threePoint:per(stats.x3pa,stats.fga,(perimeter?.34:.14)+(a.threePoint-68)*.009),
    driving:per(stats.fta,stats.fga,(a.driving-40)/80),post:perimeter?.13:.49,
    passing:per(stats.ast,stats.g?stats.g*10:0,a.passing/105),
    offBall:a.offBallMovement/110,screen:perimeter?.22:.68,
    defensiveAggression:per(stats.pf,stats.g?stats.g*4.5:0,(a.perimeterDefense+a.interiorDefense)/190),
    reboundingAggression:per(stats.trb,stats.g?stats.g*15:0,a.defensiveRebound/100),
    transition:(a.speed+a.vertical)/210,clutch:player.awards.includes('finalsMVP')?.74:.5
  };
  player.tendencies=Object.fromEntries(Object.entries(tendencies).map(([k,v])=>[k,Math.round(n(v)*1000)/1000]));
  player.styles=[...new Set([...player.styles,...Object.keys(styleTests).filter(k=>styleTests[k](a))])];
  player.traits=[
    ...(tendencies.usage>=.7?['highUsage']:[]),...(seasonAge>=32&&a.basketballIQ>=73?['mentor']:[]),
    ...(player.awards.includes('finalsMVP')?['clutch']:[]),...(player.awards.includes('mvp')?['franchiseStar']:[])
  ];
  player.traitProvenance=player.provenance==='GENERATED'?'GENERATED':'GAME_DESIGN';
  player.tendencyProvenance=player.provenance==='GENERATED'?'GENERATED':'ESTIMATED';
}
players.forEach(summarizeStyle);
export const identities=profile?.identities??Object.fromEntries(players.map(p=>[p.identityId,{identityId:p.identityId,name:p.name,awards:p.awards,provenance:'GENERATED'}]));
// Expand only the selected season. Historical source summaries stay out of mutable game instances and saves.
export function seasonDetailsFor(seasonId) {
  const archive=profile?.details;
  const values=archive?.bySeason[seasonId];
  if(!values)return undefined;
  const result={provenance:archive.provenance,sourceVersion:archive.sourceVersion};
  Object.entries(archive.tables).forEach(([group,table],index)=>{
    const row=values[index];
    result[group]=row?Object.fromEntries(table.columns.map((key,i)=>[key,row[i]])):null;
  });
  return result;
}
const f=(id,label,cost,matches)=>({id,label,cost,matches});
export const filterCatalog=[
  ...positions.map(p=>f(p,p,balance.cost.position,s=>s.pos===p||s.secondaryPositions?.includes(p))),
  ...Object.keys(styleTests).map(k=>f('style-'+k,labels[k],balance.cost.style,s=>s.styles.includes(k)||styleTests[k](s.attributes))),
  f('young','23세 이하',balance.cost.age,s=>s.age!=null&&s.age<=23),
  f('tall','205cm 이상',balance.cost.physical,s=>s.height>=205),
  ...['threePoint','passing','block'].map((k,i)=>f('attr-'+k,['3점 80+','패스 80+','블록 80+'][i],balance.cost.attribute,s=>s.attributes[k]>=80)),
  f('potential','잠재력 85+',balance.cost.potential,s=>s.potential>=85),
  ...Object.entries(balance.awards).map(([k,cost])=>f(k,labels[k==='sixth'?'sixthAward':k],cost,s=>k==='hof'?s.legendary:s.awards.includes(k)))
];
const filterById=new Map(filterCatalog.map(k=>[k.id,k]));
function settings(options) {
  const machine=options.machine??options.type??'general';
  if (!Object.hasOwn(balance.machine,machine)) throw new Error('알 수 없는 영입 방식입니다.');
  const filters=options.filters??[];
  if (new Set(filters).size!==filters.length||filters.some(k=>!filterById.has(k))) throw new Error('필터 구성을 확인하세요.');
  if (filters.length&&['general','opponent'].includes(machine)) throw new Error('이 영입 방식에서는 구매 필터를 사용할 수 없습니다.');
  return {machine,filters:filters.map(k=>filterById.get(k))};
}
export function drawCost(options={},count=1) {
  if (![1,10].includes(count)) throw new Error('1회 또는 10회만 가능합니다.');
  const {machine,filters}=settings(options);
  if (machine==='opponent'&&count!==1) throw new Error('상대 구단 영입은 1회만 가능합니다.');
  return count*(balance.machine[machine]+filters.reduce((n,k)=>n+k.cost,0));
}
function boostMatches(s,kind,options) {
  switch(kind){
    case 'season': return s.year===options.year;
    case 'starter': return s.ovr>=75;
    case 'allStar': return s.awards.includes('allStar');
    case 'prime': return s.version==='PRIME';
    case 'legend': return s.legendary;
    case 'mvp': return s.awards.includes('mvp');
    default: return false;
  }
}
// Preserve the regular draw's grade weighting when choosing a theme. The anchor
// guarantees an eligible card but is never saved or awarded as the draw result.
export function rollRecruitFilters(reward,rng){
  const anchor=sampler(preview(opponentOptions(reward)))(rng);
  const matching=filterCatalog.filter(filter=>filter.matches(anchor));
  const countRoll=rng();
  const count=countRoll<.25?1:countRoll<.75?2:3;
  const chosen=[];
  while(chosen.length<count && matching.length){
    const i=Math.floor(rng()*matching.length);
    chosen.push(matching.splice(i,1)[0].id);
  }
  return chosen;
}
export function opponentOptions(reward,choice="draw") {
  // Older saves can reference fictional seasons. Redeem those tickets from the real franchise archive.
  const exact=reward.won && legendaryPool(reward.team).some(p=>p.year===reward.year);
  return {machine:'opponent',team:reward.team,realRoster:true,year:exact?reward.year:null,requiredFilters:choice==='filterDraw'?reward.ticketFilters:choice==='positionDraw'?[reward.needPosition]:undefined,
    minimumOvr:choice==='upgradeDraw'?reward.upgradeMin:undefined,
    excludedIdentities:choice==='upgradeDraw'?reward.excludedIdentities:undefined,version:({primeDraw:'PRIME',rookieDraw:'ROOKIE'})[choice]};
}
export function opponentBoost({team,year,pool=players},rng) {
  const local=pool.filter(s=>s.team===team);
  const valid=Object.entries(balance.opponent).filter(([kind])=>local.some(s=>boostMatches(s,kind,{year})));
  const total=valid.reduce((sum,[,v])=>sum+v[0],0);
  let roll=rng()*total;
  for(const [kind,[weight]] of valid) if ((roll-=weight)<0) return kind;
  return null;
}
export function preview(options={}) {
  const {machine,filters}=settings(options);
  if(machine==='opponent' && options.realRoster){
    const required=(options.requiredFilters??[]).map(id=>{
      if(!filterById.has(id))throw Error('필터 구성을 확인하세요.');
      return filterById.get(id);
    });
    if(options.minimumOvr!=null)required.push({matches:p=>p.ovr>=options.minimumOvr});
    if(options.excludedIdentities?.length){
      const excluded=new Set(options.excludedIdentities);
      required.push({matches:p=>!excluded.has(p.identityId)});
    }
    return legendOdds(options.team,options.year,options.version,required);
  }
  if(machine==='special'&&!options.pool) throw new Error('스페셜 테마 선수 풀이 필요합니다.');
  const progress=machine==='opponent' && Number.isInteger(options.round)
    ? Math.min(1,Math.max(0,(options.round-1)/81)) : null;
  const byId=new Map();
  for (const s of options.pool??players) {
    if (['franchise','opponent'].includes(machine)&&s.team!==options.team) continue;
    if (options.version&&s.version!==options.version) continue;
    if(!byId.has(s.identityId)) byId.set(s.identityId,new Map());
    const versions=byId.get(s.identityId);
    if(!versions.has(s.version)) versions.set(s.version,[]);
    versions.get(s.version).push(s);
  }
  if(byId.size<2) throw new Error('유효한 선수 정체성이 최소 두 명 필요합니다.');
  let total=0;
  const groups=[];
  for (const versions of byId.values()) {
    const denominator=[...versions.keys()].reduce((n,v)=>n+balance.version[v],0);
    const rows=[];
    let mass=0;
    for (const [v,seasons] of versions) for(const player of seasons) {
      const matches=filters.reduce((n,k)=>n+Number(k.matches(player)),0);
      const raw=options.rewardBoost?.kind??options.boost;
      const boost=raw===true?'starter':({allstar:'allStar',legendary:'legend'}[raw]??raw);
      const factor=machine==='opponent'&&boostMatches(player,boost,options.rewardBoost??options)?balance.opponent[boost][1]:1;
      const stage=progress===null?1:Math.exp((progress-.5)*balance.progressionSlope*Math.max(0,player.ovr-70));
      const probability=stage*(player.baseWeight??1)*balance.version[v]/denominator/seasons.length*balance.filterMultiplier**matches*factor;
      rows.push({player,probability}); mass+=probability;
    }
    total+=mass; groups.push({rows,mass});
  }
  // At most one identity can exceed half the total. Preserve its conditional season distribution.
  const over=groups.find(g=>g.mass>balance.cap*total);
  return groups.flatMap(g=>{
    const scale=!over?1/total:g===over?balance.cap/g.mass:(1-balance.cap)/(total-over.mass);
    return g.rows.map(row=>({...row,probability:row.probability*scale}));
  });
}
// Buy the available ten-packs first, then singles. Some themed pools permit
// singles but cannot fill their rookie or prime slot with two identities.
export function walletOdds(options,coins,goal){
  const price=drawCost(options);
  if(!Number.isSafeInteger(coins) || coins<0 || !price)throw Error('코인 예산을 확인하세요.');
  const cards=Math.floor(coins/price),remaining=coins-price*cards;
  if(!cards)return {cards,remaining,chance:0,expected:0};
  const ordinary=preview(options);
  let packs=Math.floor(cards/10),guaranteed=[];
  if(packs){
    try{
      guaranteed=['ROOKIE','PRIME'].map(version=>preview({...options,version}));
    }catch{
      packs=0;
    }
  }
  let logMiss=0,expected=0;
  const slots=[[ordinary,cards-2*packs],...guaranteed.map(rows=>[rows,packs])];
  for(const [rows,count] of slots){
    const hit=Math.min(1,rows.reduce((sum,row)=>sum+(goal(row.player)?row.probability:0),0));
    logMiss+=count*Math.log1p(-hit);
    expected+=count*hit;
  }
  return {cards,remaining,chance:logMiss===0?0:-Math.expm1(logMiss),expected};
}
// Compile the same displayed probability table into a cumulative distribution for repeated simulation.
export function sampler(rows) {
  const cumulative=new Float64Array(rows.length);
  let sum=0;
  rows.forEach(({probability},i)=>{ sum+=probability; cumulative[i]=sum; });
  if(!rows.length || Math.abs(sum-1)>1e-8) throw new Error('잘못된 확률표입니다.');
  return rng=>{
    const target=rng();
    let lo=0,hi=rows.length-1;
    while(lo<hi) {
      const middle=Math.floor((lo+hi)/2);
      if(target<cumulative[middle]) hi=middle;
      else lo=middle+1;
    }
    return rows[lo].player;
  };
}
export function draw(options={},count=1,rng=Math.random) {
  drawCost(options,count);
  const normal=sampler(preview(options));
  const slots=count===10?[...Array(8).fill(normal),sampler(preview({...options,version:'ROOKIE'})),sampler(preview({...options,version:'PRIME'}))]:[normal];
  return slots.map(sample=>sample(rng));
}
