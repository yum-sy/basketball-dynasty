import {rivalTeam} from './run-rules.js';
import {buildRotation} from './club-market.js';
import {legendaryPool,legendarySeasons} from './legend-rosters.js';
import {economy} from '../data/economy.js';
import {availabilityCost,settleOpponent} from './opponent-load.js';
import {freshHealth,available} from './health.js';
import {trainingRoom} from './training-caps.js';
import {attributes,overall,players,teams} from './data.js';
import {towerCandidates} from './tower.js';
import {clamp,positions,random,rules,salaryFor,shuffle} from './rules.js';
export const east=['ATL','BOS','BKN','CHA','CHI','CLE','DET','IND','MIA','MIL','NYK','ORL','PHI','TOR','WAS'];
const clubPools=new Map();
const teamSet=new Set(teams);
export function poolFor(team){
  if(!clubPools.has(team))clubPools.set(team,players.filter(p=>p.team===team));
  return clubPools.get(team);
}
export function snapshot(p,s,years=1){
  return {...p,age:p.age??23,sourceSeasonId:p.id,baseOvr:p.ovr,growth:0,stars:1,copies:0,fatigue:0,injury:0,condition:100,stress:20,morale:65,sharpness:75,health:freshHealth(p),trainedAt:-1,
    ...(s.mode==='career'?{salary:salaryFor(p.ovr),years}:{} )};
}
export function generated(s,pos,ovr,emergency=false) {
  const number=++s.serial,id='gen-'+s.season+'-'+number;
  const surnames=['강','고','권','김','도','문','박','서','신','안','오','유','이','임','전','정','조','차','최','한'];
  const names=['도현','민수','준','지후','건우','시온','민재','서진','현우','정민','재윤','선호','유찬','동혁','하진','준혁'];
  const name=surnames[Math.floor(random(s)*surnames.length)]+names[Math.floor(random(s)*names.length)];
  const potentialBand=random(s)*100;
  const [low,high]=potentialBand<15?[38,49]:potentialBand<55?[50,69]:potentialBand<80?[70,79]:
    potentialBand<95?[80,89]:potentialBand<99?[90,94]:potentialBand<99.9?[95,99]:[100,100];
  const potential=emergency?52:low+Math.floor(random(s)*(high-low+1));
  const height=179+positions.indexOf(pos)*5+Math.floor(random(s)*10);
  const weight=Math.round((height-105)*(.96+random(s)*.22));
  const inside=['C','PF'].includes(pos);
  const ratings=Object.fromEntries(attributes.map(key=>{
    const roleBonus=['block','vertical','interiorDefense','offensiveRebound','strength'].includes(key)?(inside?5:-4):
      ['passing','speed','perimeterDefense','ballHandling','threePoint'].includes(key)?(inside?-4:4):0;
    return [key,key==='potential'?potential:clamp(ovr+Math.round(random(s)*10)-5+roleBonus,1,100)];
  }));
  // Match the rating that will be displayed after the player's first development reward.
  if(s.mode==='legendary')ovr=overall(ratings,pos);
  return {...snapshot({id,identityId:id,name,team:s.team,pos,ovr,version:'ROOKIE',year:s.season,age:emergency?24:19,potential,attributes:ratings,height,weight,styles:[inside?'rebounder':'playmaker'],awards:[],secondaryPositions:[],legendary:false,passive:null,baseWeight:Math.exp(-(ovr-60)/19),provenance:'GENERATED'},s),emergency};
}
// Opening teams draft role players across the franchise's real seasons. Keep
// a different card of the same player from filling a second contract.
const openingPools=new Map();
function openingPool(team){
  if(!openingPools.has(team)){
    const pool=legendaryPool(team);
    const stars=new Set(pool.filter(p=>p.legendary || p.ovr>=85 ||
      p.awards.some(award=>['mvp','finalsMVP','allNBA','allStar'].includes(award))).map(p=>p.identityId));
    openingPools.set(team,pool.filter(p=>!stars.has(p.identityId)));
  }
  return openingPools.get(team);
}
export function openingLegendRoster(s,carry,previous=[]){
  const pool=openingPool(s.team);
  const used=new Set(previous.map(p=>p.identityId));
  const prospect=p=>p.age<=25 && trainingRoom(p)>=1;
  let prospects=carry && prospect(carry)?1:0;
  const pick=(pos,target,low,high,preferProspect=false)=>{
    const poolForRole=pool.filter(p=>(!pos||p.pos===pos) && !used.has(p.identityId));
    const tier=poolForRole.filter(p=>p.ovr>=low && p.ovr<=high);
    const young=preferProspect && prospects<2?tier.filter(prospect):[];
    const available=young.length?young:tier.length?tier:poolForRole;
    const nearest=Math.min(...available.map(p=>Math.abs(p.ovr-target)));
    // Pick the identity first so that long careers get no extra chances.
    const candidates=new Map();
    for(const p of available){
      if(Math.abs(p.ovr-target)>nearest+1)continue;
      if(!candidates.has(p.identityId))candidates.set(p.identityId,[]);
      candidates.get(p.identityId).push(p);
    }
    const versions=[...candidates.values()][Math.floor(random(s)*candidates.size)];
    const card=versions[Math.floor(random(s)*versions.length)];
    used.add(card.identityId);
    if(prospect(card))prospects++;
    return snapshot(structuredClone(card),s);
  };
  const lead=carry??pick(null,77,75,79);
  used.add(lead.identityId);
  const starters=shuffle(s,positions.filter(pos=>pos!==lead.pos))
    .map((pos,i)=>pick(pos,[70,69,68,68][i],68,74,true));
  // Designate an available low-tier backup first; a few franchises have
  // no historical centers below 60. Every position still gets two contracts.
  const lower=pick(null,56,1,59);
  const bench=shuffle(s,positions.filter(pos=>pos!==lower.pos))
    .map((pos,i)=>pick(pos,[64,63,62,61][i],60,67,true));
  return [lead,...starters,...bench,lower,pick(null,55,1,59,true),pick(null,54,1,59,true)];
}
// Historical signings use this career profile's cards, contracts and cash limits.
export function recruitFranchiseAlumnus(s,team,roster,budget,year=s.season){
  const account=s.aiAccounts?.[team];
  if(s.mode==='career' && year>2020 && account && roster.length===12){
    buildRotation(account,roster,poolFor(team),(card,years)=>snapshot(card,s,years));
    return;
  }
  if(s.difficulty!=='Legendary')return;
  const payroll=roster.reduce((sum,p)=>sum+p.salary,0);
  const alumni=poolFor(team).filter(p=>p.year!==year).sort((a,b)=>b.ovr-a.ovr);
  for(const card of alumni){
    const owned=roster.find(p=>p.identityId===card.identityId);
    const outgoing=owned??roster.filter(p=>p.pos===card.pos).sort((a,b)=>a.ovr-b.ovr)[0];
    if(!outgoing || outgoing.pos!==card.pos || outgoing.id===card.id || card.ovr<outgoing.ovr+3)continue;
    const extra=salaryFor(card.ovr)-outgoing.salary;
    if(extra>rules.cap*economy.alumniPayrollShare || payroll+extra>budget)continue;
    roster[roster.indexOf(outgoing)]=snapshot(card,s,2);
    return;
  }
}

export function assemble(s,team,desiredYear=s.season,target=66){
  const pool=s.mode==="legendary"?legendaryPool(team):poolFor(team);
  const byYear=new Map();
  for(const p of pool){const list=byYear.get(p.year)??[];list.push(p);byYear.set(p.year,list);}
  const key=[...byYear.keys()].sort((a,b)=>Math.abs(a-desiredYear)-Math.abs(b-desiredYear))[0];
  const candidates=shuffle(s,byYear.get(key)??[]).sort((a,b)=>b.ovr-a.ovr);
  if(s.mode==='legendary'){
    const available=candidates.filter((p,i)=>candidates.findIndex(x=>x.identityId===p.identityId)===i);
    const take=pos=>{
      const index=available.findIndex(p=>p.pos===pos);
      return index<0?null:available.splice(index,1)[0];
    };
    // Reserve every available natural starter before filling an unavailable
    // position with the nearest real teammate from the same season.
    const five=positions.map(take);
    for(let i=0;i<five.length;i++){
      if(five[i] || !available.length)continue;
      const distance=p=>Math.abs(positions.indexOf(p.pos)-i);
      const closest=available.reduce((best,p,j)=>distance(p)<distance(available[best])?j:best,0);
      five[i]=available.splice(closest,1)[0];
    }
    const roster=five.filter(Boolean);
    for(let i=5;i<12 && available.length;i++)roster.push(take(positions[i%5])??available.shift());
    return roster.map(p=>snapshot(p,s));
  }
  const roster=[],used=new Set();
  for(let i=0;i<12;i++){
    const pos=positions[i%5];
    const p=candidates.find(p=>p.pos===pos&&!used.has(p.identityId))??(i>=5?candidates.find(p=>!used.has(p.identityId)):null);
    if(p){roster.push(snapshot(p,s));used.add(p.identityId);}
    else roster.push({...generated(s,pos,clamp(Math.round(target+(random(s)-.5)*14-(i>=5?6:0)),40,95)),team});
  }
  if(s.season===2020 && team!==s.team)recruitFranchiseAlumnus(s,team,roster,rules.cap*economy.budgets.contender,key);
  return roster;
}
export function calendar(s){
  const rest=shuffle(s,teams.filter(t=>t!==s.team));
  const ring=[s.team,...rest],rounds=[];
  for(let r=0;r<ring.length-1;r++){
    const pairs=[];
    for(let j=0;j<ring.length/2;j++){const pair=[ring[j],ring[ring.length-1-j]];pairs.push(((j===0?r:j)+s.season)%2?pair:pair.reverse());}
    rounds.push(pairs);ring.splice(1,0,ring.pop());
  }
  return rounds;
}
export const ranking=s=>Object.entries(s.table).sort((a,b)=>b[1].w-a[1].w || (b[1].diff-a[1].diff) || a[0].localeCompare(b[0])).map(([team])=>team);
export function careerPlayoffResult(s){
  const series=[];
  for(const game of s.history){
    if(game.season!==s.season || game.phase!=='playoffs')continue;
    if(series.at(-1)?.opponent!==game.opponent)series.push({opponent:game.opponent,wins:0,losses:0});
    series.at(-1)[game.won?'wins':'losses']++;
  }
  return {round:series.length,series:series.at(-1),champion:s.champion===s.team};
}
export function seedLeague(s){
  s.table=Object.fromEntries(teams.map(team=>[team,{w:0,l:0,diff:0}]));
  s.aiStrength??={};
  for(const team of teams){
    if(s.aiStrength[team]===undefined){
      const pool=poolFor(team);
      const season=pool.filter(p=>p.year===2020||p.year===2021);
      const best=(season.length?season:pool).map(p=>p.ovr).sort((a,b)=>b-a).slice(0,8);
      s.aiStrength[team]=best.length?best.reduce((a,b)=>a+b,0)/best.length:60+random(s)*15;
    }
  }
  s.calendar=calendar(s);s.round=0;s.games=0;s.wins=0;s.losses=0;s.playoffs=null;
}
function record(s,home,away,margin,homeWon=margin>0){
  for(const [team,delta,won] of [[home,margin,homeWon],[away,-margin,!homeWon]]){
    const row=s.table[team];
    row[won?'w':'l']++;
    row.diff+=delta;
  }
}
export function seasonOpponent(s,team){
  s.aiRosters??={};
  let roster=s.aiRosters[team];
  if(!roster){
    const source={...s,rng:s.clubRosterRng??((s.rng^0x3ef07145)>>>0)};
    roster=assemble(source,team,s.season,s.aiStrength[team]);
    s.clubRosterRng=source.rng;
    s.serial=source.serial;
  }
  if(roster.filter(available).length<5){
    roster=[...roster];
    while(roster.filter(available).length<5){
      const index=roster.findIndex(p=>!available(p));
      const player=generated(s,roster[index]?.pos??positions[0],46,true);
      player.team=team;
      if(roster.length<12)roster.push(player);
      else roster[index]=player;
    }
  }
  s.aiRosters[team]=roster;
  return roster;
}
function aiMargin(s,a,b){
  let difference=s.aiStrength[a]-s.aiStrength[b];
  if(s.mode==='career'){
    difference+=availabilityCost(seasonOpponent(s,b))-availabilityCost(seasonOpponent(s,a));
  }
  const margin=Math.round(difference*.72+1.6+(random(s)+random(s)+random(s)-1.5)*22)||1;
  if(s.mode==='career'){
    settleOpponent(s,a,margin>0);
    settleOpponent(s,b,margin<0);
  }
  return margin;
}
export function finishRound(s,score,forfeitSide=null){
  const pairs=s.calendar[s.round%s.calendar.length];
  const userPair=pairs.find(pair=>pair.includes(s.team));
  const scheduled=userPair.find(team=>team!==s.team);
  function opponentSwap(team){
    if(s.mode!=='legendary'||scheduled===s.opponent)return team;
    if(team===scheduled)return s.opponent;
    return team===s.opponent?scheduled:team;
  }
  for(const pair of pairs){
    const [a,b]=pair.map(opponentSwap);
    const userGame=a===s.team || b===s.team;
    const margin=userGame?(a===s.team?1:-1)*(score[0]-score[1]):aiMargin(s,a,b);
    const homeWon=userGame && forfeitSide!=null?(a===s.team)===(forfeitSide===1):margin>0;
    record(s,a,b,margin,homeWon);
  }
  s.round++;

}
// Use the real eight-man rotation, without modifying any historical ratings.
// Cache by team-season only. No user ratings, record or seed in this score.
const strengths=new Map();
export function rotationStrength(row){
  const key=row.team+'-'+row.year;
  if(!strengths.has(key)){
    const pool=legendaryPool(row.team).filter(p=>p.year===row.year).sort((a,b)=>b.ovr-a.ovr);
    const starters=positions.map(pos=>pool.find(p=>p.pos===pos)).filter(Boolean);
    const rotation=starters.concat(pool.filter(p=>!starters.includes(p))).slice(0,8);
    strengths.set(key,rotation.reduce((sum,p)=>sum+p.ovr,0)/Math.max(1,rotation.length));
  }
  return strengths.get(key);
}
function stretchPool(s,eligible){
  if(s.games<41)return eligible;
  const seen=new Set(s.history.map(g=>g.opponent+'-'+g.opponentYear));
  const fresh=eligible.filter(row=>!seen.has(row.team+'-'+row.year));
  const sorted=(fresh.length?fresh:eligible).sort((a,b)=>rotationStrength(b)-rotationStrength(a));
  const share=.75-.55*(s.games-41)/40;
  return sorted.slice(0,Math.ceil(sorted.length*share));
}
// One optional alternate per nine-game stretch. Deterministic and independent
// of the draw stream. The default opponent stays playable with one tap.
function alternateFixture(s,pool,current){
  const offset=s.games-6;
  if(offset<0||s.games>=81)return;
  const block=Math.floor(offset/9);
  if(offset%9!==((s.goalSeed>>>0)+block*5)%7)return;
  const recent=new Set(s.history.slice(-4).map(g=>g.opponent));
  const others=pool.filter(row=>row.team!==current.team&&!recent.has(row.team));
  if(!others.length)return;
  // Let the coach take a shot at last run's nemesis, only inside the same
  // historical win-rate and rotation bands as a regular alternate.
  const rival=rivalTeam(s);
  if(rival && s.games>=41){
    const rematch=others.find(row=>row.team===rival);
    if(rematch)return {team:rematch.team,year:rematch.year};
  }
  // Favor a different risk profile without leaving the season's difficulty band.
  const ordered=others.sort((a,b)=>rotationStrength(b)-rotationStrength(a));
  const strong=rotationStrength(current)<=rotationStrength(ordered[Math.floor(ordered.length/2)]);
  const span=Math.max(1,Math.floor(ordered.length/4));
  const index=((s.goalSeed>>>0)+block*17)%span;
  const alt=ordered[strong?index:ordered.length-1-index];
  return {team:alt.team,year:alt.year};
}
export function setOpponent(s){
  delete s.alternate;
  if(['ended','offseason'].includes(s.phase)){s.opponent=null;return;}
  if(s.phase==='playoffs'){
    const series=s.playoffs.series.find(x=>x.a===s.team||x.b===s.team);
    s.opponent=series?.a===s.team?series.b:series?.a;
    if(series){
      const rank=ranking(s);
      const hasHomeCourt=rank.indexOf(s.team)<rank.indexOf(s.opponent);
      const game=series.aw+series.bw+1;
      const topSeedHome=s.playoffs.round===4?[1,2,5].includes(game):game!==2;
      s.home=hasHomeCourt===topSeedHome;
    }
    return;
  }
  if(s.mode==='career'){
    const pair=s.calendar[s.round]?.find(p=>p.includes(s.team));
    s.opponent=pair?.find(t=>t!==s.team);s.home=pair?.[0]===s.team;
  }else{
    const records=legendarySeasons.filter(row=>teamSet.has(row.team)&&row.team!==s.team&&row.team!==s.opponent&&row.wins+row.losses>0);
    if(records.length){
      let eligible;
      if(s.phase==='regular'){
        const [lo,hi]=rules.opponentBands.find(([through])=>s.games<through).slice(1);
        const distance=row=>{
          const pct=row.wins/(row.wins+row.losses);
          return Math.max(0,lo-pct,pct-hi);
        };
        const closest=Math.min(...records.map(distance));
        eligible=stretchPool(s,records.filter(row=>distance(row)===closest));
      }else{
        const tier=towerCandidates(legendarySeasons,s.floor).filter(row=>teamSet.has(row.team));
        const different=tier.filter(row=>row.team!==s.opponent);
        const otherSeason=tier.filter(row=>row.team!==s.opponent||row.year!==s.opponentYear);
        eligible=different.length?different:otherSeason.length?otherSeason:tier;
        if(!eligible.length)throw Error('이 단계에 필요한 역사적 플레이오프 결과가 없습니다.');

      }
      const candidates=eligible.length?eligible:records;
      const selected=candidates[Math.floor(random(s)*candidates.length)];
      if(s.phase==='regular'){
        const other=alternateFixture(s,candidates,selected);
        if(other)s.alternate=other;
      }
      s.opponent=selected.team;s.opponentYear=selected.year;return;
    }
    const available=teams.filter(t=>t!==s.opponent&&t!==s.team&&poolFor(t).length>=2);
    const sorted=shuffle(s,available.length?available:teams.filter(t=>t!==s.team)).sort((a,b)=>s.aiStrength[a]-s.aiStrength[b]);
    const progress=s.phase==='tower'?.55+.42*(s.floor-1)/14:.12+.53*s.games/82;
    const index=clamp(Math.floor((progress+(random(s)-.5)*.45)*sorted.length),0,sorted.length-1);
    s.opponent=sorted[index];
    const years=[...new Set(poolFor(s.opponent).map(p=>p.year))];
    s.opponentYear=years[Math.floor(random(s)*years.length)]??2020;
  }
}
function pairTeams(seeds){return [[0,7],[3,4],[1,6],[2,5]].map(([a,b])=>({a:seeds[a],b:seeds[b],aw:0,bw:0}));}
export function beginPlayoffs(s){
  const ranked=ranking(s);
  s.playoffs={round:1,series:[...pairTeams(ranked.filter(t=>east.includes(t))),...pairTeams(ranked.filter(t=>!east.includes(t)))]};
  s.phase='playoffs';
  advanceBracket(s);
}
export function advanceBracket(s,won){
  const bracket=s.playoffs;
  for(;;){
    const target=bracket.round===4?3:2;
    for(const x of bracket.series){
      const user=x.a===s.team||x.b===s.team;
      if(user && typeof won==='boolean'){const aWins=x.a===s.team?won:!won;x[aWins?'aw':'bw']++;}
      if(!user)while(x.aw<target&&x.bw<target){x[aiMargin(s,x.a,x.b)>0?'aw':'bw']++;}
    }
    won=undefined;
    if(bracket.series.some(x=>Math.max(x.aw,x.bw)<target)){setOpponent(s);return;}
    const winners=bracket.series.map(x=>x.aw===target?x.a:x.b);
    if(winners.length===1){s.champion=winners[0];s.phase='offseason';setOpponent(s);return;}
    bracket.round++;bracket.series=[];
    for(let i=0;i<winners.length;i+=2)bracket.series.push({a:winners[i],b:winners[i+1],aw:0,bw:0});
  }
}
export function grant(s){
  const rank=ranking(s).indexOf(s.team);
  s.coins+=rules.grants[Math.min(5,Math.floor(rank/5))]+Math.round(clamp((75-s.roster.reduce((a,p)=>a+p.ovr,0)/Math.max(1,s.roster.length))/3,0,10));
}
