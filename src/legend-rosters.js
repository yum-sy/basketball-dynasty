// Historical player-team seasons from the historical ETL. 2026-27 membership
// uses the ESPN team roster snapshot of 2026-12-04. Current ratings are estimates.
import archive from '../data/legend-rosters.json' with {type:'json'};
import {attributes} from '../data/balance.js';

const versions=['ROOKIE','STANDARD','PRIME','VETERAN'];
const pools=new Map();
export const legendarySeasons=archive.seasons.map(([team,year,wins,losses,p,f,c])=>({
  team,year,wins,losses,playoffs:!!p,conferenceChampion:!!f,champion:!!c
}));
export function legendaryPool(team){
  if(!pools.has(team)){
    const pool=(archive.cards[team]??[]).map(([index,year,pos,ovr,age,height,v,encoded,awards,hall])=>{
      const [identityId,name]=archive.names[index];
      const raw=atob(encoded);
      const ratings=Object.fromEntries(attributes.map((key,i)=>[key,raw.charCodeAt(i)]));
      return {id:identityId+'-'+year+'-'+team,identityId,name,team,year,pos,ovr,age,height,
        version:versions[v],attributes:ratings,potential:ratings.potential,awards,legendary:!!hall,
        styles:[],secondaryPositions:[],passive:archive.passives[identityId]??null,provenance:'DERIVED'};
    });
    pools.set(team,pool);
  }
  return pools.get(team);
}
export function legendGrade(p){
  if(p.legendary||p.awards.includes('hof'))return 'hall';
  if(p.awards.includes('mvp'))return 'mvp';
  if(p.ovr>=90||p.awards.includes('finalsMVP'))return 'superstar';
  if(p.ovr>=85||p.awards.includes('allStar'))return 'allStar';
  if(p.ovr>=75)return 'starter';
  if(p.ovr>=68)return 'rotation';
  return p.ovr>=60?'bench':'common';
}
// Grade first, then identity, then season. Long careers do not buy extra tickets.
const weights={common:24,bench:35,rotation:25,starter:12,allStar:3,superstar:.65,mvp:.25,hall:.1};
export function legendOdds(team,year,version,required=[]){
  const buckets=new Map();
  for(const p of legendaryPool(team)){
    if(year!=null && year!==p.year)continue;
    if(version && p.version!==version)continue;
    if(!required.every(filter=>filter.matches(p)))continue;
    const grade=legendGrade(p);
    if(!buckets.has(grade))buckets.set(grade,new Map());
    const group=buckets.get(grade);
    if(!group.has(p.identityId))group.set(p.identityId,[]);
    group.get(p.identityId).push(p);
  }
  if(!buckets.size)throw Error('이 시즌의 영입 선수가 없습니다.');
  const total=[...buckets.keys()].reduce((sum,key)=>sum+weights[key],0);
  const rows=[];
  for(const [grade,identities] of buckets){
    const share=weights[grade]/total/identities.size;
    for(const seasons of identities.values()){
      for(const player of seasons)rows.push({player,probability:share/seasons.length});
    }
  }
  return rows;
}
